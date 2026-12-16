import base64
import binascii
import csv
import io
import logging
import re
import zipfile
from datetime import datetime
from pathlib import Path

import openpyxl
import xlrd
from openpyxl.utils.exceptions import InvalidFileException

logger = logging.getLogger(__name__)

MAX_UPLOAD_BYTES = 5 * 1024 * 1024  # 5MB
PREVIEW_ROW_COUNT = 5
ALLOWED_EXTENSIONS = (".csv", ".xls", ".xlsx")
MAX_HEADER_ROWS = 5  # xls·xlsx 위쪽에서 여러 줄로 나뉜 열 이름을 최대 몇 줄까지 합칠지
# 업로드한 파일을 저장하는 폴더: backend/launcher/feature/data
UPLOAD_DIR = Path(__file__).resolve().parents[2] / "launcher" / "feature" / "data"


class UploadService:

    def safe_filename(self, filename, extension):
        # 경로(../ 등)를 떼고 파일 이름만 남기며, 글자·숫자·한글·_·-·. 외의 문자는 _로 바꾼다
        name = re.sub(r"[^\w.\-가-힣]", "_", Path(filename).name).strip("._") or f"upload{extension}"
        if not name.lower().endswith(extension):
            name += extension
        # 같은 이름이 이미 있으면 덮어쓰지 않고 저장 시각을 붙인다
        if (UPLOAD_DIR / name).exists():
            name = f"{name[:-len(extension)]}_{datetime.now():%Y%m%d_%H%M%S}{extension}"
        return name

    def read_csv_rows(self, text):
        # csv: 보통은 첫 줄이 열 이름, 나머지 줄이 행
        # 통계 사이트 csv처럼 열 이름이 여러 줄로 나뉘어 첫 줄 이름이 겹치면 (2025 / 계 / 소계 → 2025_계_소계),
        # 겹친 열에 숫자가 처음 나오는 줄 전까지를 열 이름 줄로 보고 이어 붙인다 (최대 MAX_HEADER_ROWS줄)
        # 첫 줄은 "2025" 같은 연도 열 이름도 숫자로 보이므로 둘째 줄부터 숫자를 찾는다
        table = [row for row in csv.reader(io.StringIO(text)) if row]  # 완전히 빈 줄은 뺌
        if not table or not any(table[0]):
            raise ValueError("첫 줄에 열 이름이 있는 csv를 올려 주세요.")
        width = max(len(row) for row in table)
        table = [row + [""] * (width - len(row)) for row in table]
        columns = range(width)

        header_end = 1
        headers = self.merge_header_names(table[:header_end], columns)
        duplicated = [column for column in columns if headers.count(headers[column]) > 1]
        if duplicated:
            # 숫자가 없거나 너무 아래에 있으면 열 이름 줄과 데이터 줄을 구분할 수 없으므로 첫 줄만 쓰고 아래에서 거절한다
            data_start = next(
                (index for index in range(1, len(table))
                 if any(self.is_number(table[index][column]) for column in duplicated)),
                None,
            )
            if data_start is not None and data_start <= MAX_HEADER_ROWS:
                header_end = data_start
                headers = self.merge_header_names(table[:header_end], columns)
        if len(set(headers)) != len(headers):
            raise ValueError("열 이름이 겹치는 csv는 읽을 수 없습니다.")
        return headers, [dict(zip(headers, row)) for row in table[header_end:]]

    def is_number(self, value):
        # "75878", "1,234", "-3.5"처럼 숫자로 읽을 수 있는 칸인지
        return re.fullmatch(r"-?\d+(\.\d+)?", value.strip().replace(",", "")) is not None

    def merge_header_names(self, header_rows, columns):
        # 열마다 위에서 아래로 열 이름 줄을 이어 붙인다. 같은 글자가 반복되면 한 번만 쓴다 (범죄별(1) / 범죄별(1) → 범죄별(1))
        names = []
        for column in columns:
            parts = []
            for row in header_rows:
                if row[column] and row[column] not in parts:
                    parts.append(row[column])
            names.append("_".join(parts) or f"column_{column + 1}")
        return names

    def xls_cell_text(self, cell, datemode):
        # 엑셀 칸 값을 csv처럼 문자열로: 4202888.0 → "4202888", 날짜 → "2017-01-01", 빈 칸 → ""
        if cell.ctype == xlrd.XL_CELL_NUMBER:
            return str(int(cell.value)) if float(cell.value).is_integer() else str(cell.value)
        if cell.ctype == xlrd.XL_CELL_DATE:
            moment = xlrd.xldate_as_datetime(cell.value, datemode)
            return moment.date().isoformat() if moment.time() == datetime.min.time() else moment.isoformat(sep=" ")
        if cell.ctype == xlrd.XL_CELL_BOOLEAN:
            return "TRUE" if cell.value else "FALSE"
        if cell.ctype in (xlrd.XL_CELL_EMPTY, xlrd.XL_CELL_BLANK, xlrd.XL_CELL_ERROR):
            return ""
        return str(cell.value).strip()

    def read_xls_rows(self, content):
        # xls(옛 엑셀 형식): 첫 번째 시트만 읽고, 열 이름 찾기는 build_sheet_rows가 한다
        try:
            book = xlrd.open_workbook(file_contents=content)
        except xlrd.XLRDError as error:
            raise ValueError("xls 파일을 읽을 수 없습니다.") from error
        sheet = book.sheet_by_index(0)
        if sheet.nrows == 0 or sheet.ncols == 0:
            raise ValueError("첫 번째 시트가 비어 있는 xls입니다.")
        table = [[self.xls_cell_text(cell, book.datemode) for cell in sheet.row(index)] for index in range(sheet.nrows)]
        has_number = [any(cell.ctype == xlrd.XL_CELL_NUMBER for cell in sheet.row(index)) for index in range(sheet.nrows)]
        return self.build_sheet_rows(table, has_number)

    def xlsx_cell_text(self, value):
        # xlsx 칸 값을 xls와 같은 모양의 문자열로: 4202888.0 → "4202888", 날짜 → "2017-01-01", 빈 칸 → ""
        if value is None:
            return ""
        if isinstance(value, bool):
            return "TRUE" if value else "FALSE"
        if isinstance(value, float) and value.is_integer():
            return str(int(value))
        if isinstance(value, datetime):
            return value.date().isoformat() if value.time() == datetime.min.time() else value.isoformat(sep=" ")
        return str(value).strip()

    def read_xlsx_rows(self, content):
        # xlsx(지금 엑셀 기본 형식): 첫 번째 시트만 읽고, 수식은 계산된 값으로 읽는다
        try:
            book = openpyxl.load_workbook(io.BytesIO(content), read_only=True, data_only=True)
        except (InvalidFileException, zipfile.BadZipFile, OSError, KeyError, ValueError) as error:
            raise ValueError("xlsx 파일을 읽을 수 없습니다.") from error
        try:
            values = [list(row) for row in book.worksheets[0].iter_rows(values_only=True)]
        finally:
            book.close()
        if not any(value is not None for row in values for value in row):
            raise ValueError("첫 번째 시트가 비어 있는 xlsx입니다.")
        width = max(len(row) for row in values)
        values = [row + [None] * (width - len(row)) for row in values]
        table = [[self.xlsx_cell_text(value) for value in row] for row in values]
        has_number = [
            any(isinstance(value, (int, float)) and not isinstance(value, bool) for value in row) for row in values
        ]
        return self.build_sheet_rows(table, has_number)

    def build_sheet_rows(self, table, has_number):
        # xls·xlsx 공통: 숫자가 처음 나오는 줄 전까지를 열 이름 줄로 보고,
        # 여러 줄이면 위에서 아래로 이어 붙인다 (인구 / 합계 / 남자 → 인구_합계_남자)
        numeric_rows = [index for index, flag in enumerate(has_number) if flag]
        header_end = numeric_rows[0] if numeric_rows and 0 < numeric_rows[0] <= MAX_HEADER_ROWS else 1
        # 맨 위에서 칸 하나만 채워진 줄(표 제목, "(단위 : 대)" 같은 안내)은 열 이름이 아니라서 건너뛴다
        header_start = 0
        while header_start < header_end - 1 and sum(1 for value in table[header_start] if value) <= 1:
            header_start += 1
        # 열 이름도 값도 전부 빈 열(엑셀 왼쪽 여백 등)은 뺀다
        kept_columns = [
            column for column in range(len(table[0]))
            if any(row[column] for row in table[header_start:])
        ]

        headers = []
        for name in self.merge_header_names(table[header_start:header_end], kept_columns):
            unique_name, number = name, 2
            while unique_name in headers:  # 같은 이름이 또 나오면 _2, _3을 붙여 구분
                unique_name, number = f"{name}_{number}", number + 1
            headers.append(unique_name)
        rows = [
            dict(zip(headers, (row[column] for column in kept_columns))) for row in table[header_end:]
            if any(row[column] for column in kept_columns)  # 완전히 빈 줄은 뺌
        ]
        return headers, rows

    def summarize_csv(self, filename, data):
        # 업로드한 csv·xls·xlsx를 검사·요약하고 backend/launcher/feature/data에 저장한다
        # 잘못된 파일은 저장하지 않고 ValueError로 거절 (라우터가 400으로 바꿈)
        extension = Path(filename).suffix.lower()
        if extension not in ALLOWED_EXTENSIONS:
            raise ValueError("csv, xls, xlsx 파일만 올릴 수 있습니다.")
        try:
            content = base64.b64decode(data, validate=True)
        except (binascii.Error, ValueError) as error:
            raise ValueError("파일 내용을 읽을 수 없습니다.") from error
        if len(content) > MAX_UPLOAD_BYTES:
            raise ValueError("파일은 5MB까지 올릴 수 있습니다.")
        if extension == ".xls":
            headers, rows = self.read_xls_rows(content)
        elif extension == ".xlsx":
            headers, rows = self.read_xlsx_rows(content)
        else:
            try:
                text = content.decode("utf-8-sig")
            except UnicodeDecodeError as error:
                raise ValueError("UTF-8로 저장된 csv만 읽을 수 있습니다.") from error
            headers, rows = self.read_csv_rows(text)
        if not rows:
            raise ValueError("데이터 행이 없는 파일입니다.")

        columns = []
        for header in headers:
            missing_count = sum(1 for row in rows if not (row.get(header) or "").strip())
            columns.append({
                "name": header,
                "missing_count": missing_count,
                "missing_rate": round(missing_count / len(rows) * 100, 2),
            })
        preview_rows = [
            {header: (row.get(header) or None) for header in headers}
            for row in rows[:PREVIEW_ROW_COUNT]
        ]
        # 검사를 모두 통과한 파일만 받은 그대로(바이트) 저장
        UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
        saved_filename = self.safe_filename(filename, extension)
        (UPLOAD_DIR / saved_filename).write_bytes(content)
        logger.info("파일 업로드 저장: %s → %s, 행 %d개, 열 %d개", filename, saved_filename, len(rows), len(headers))
        return {
            "filename": filename,
            "saved_filename": saved_filename,
            "size_bytes": len(content),
            "row_count": len(rows),
            "column_count": len(headers),
            "columns": columns,
            "preview_rows": preview_rows,
        }
