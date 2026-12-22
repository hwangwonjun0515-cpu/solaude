import os

import httpx
import pandas as pd

from .crime_repository import CrimeRepository


GEOCODE_URL = "https://maps.googleapis.com/maps/api/geocode/json"

# 구 이름만으로는 실제 경찰서 이름이 안 나오는 곳 (서울중경찰서는 없다)
STATION_NAME_EXCEPTIONS = {"중구": "서울중부경찰서"}


class GmapRepository:

    def __init__(self):
        pass

    def extract_police_station(self) -> pd.DataFrame:
        api_key = os.getenv("GOOGLE_MAPS_API_KEY")
        if not api_key:
            raise RuntimeError("GOOGLE_MAPS_API_KEY 환경 변수를 backend/.env에 설정하세요.")

        # 구 이름으로 경찰서 이름을 만든다 (강남구 → 서울강남경찰서)
        districts = CrimeRepository().extract()["district"]
        station_names = [
            STATION_NAME_EXCEPTIONS.get(district, "서울" + district[:-1] + "경찰서")
            for district in districts
        ]
        seoul_districts = set(districts)

        rows = []
        with httpx.Client(timeout=10) as client:
            for name in station_names:
                result = self._geocode(client, api_key, name, {"address": name})[0]
                address = result["formatted_address"]
                location = result["geometry"]["location"]
                print(f"{name} 위도: {location['lat']}, 경도: {location['lng']}")
                # 주소에서 서울 25개 구 이름과 같은 단어를 자치구로 쓴다 ('강북경찰서입구' 같은 단어 제외)
                gu_names = [word for word in address.split() if word in seoul_districts]
                if not gu_names:
                    # 주소에 구가 없으면(예: 같은 이름의 버스 정류장) 좌표로 주소를 다시 찾는다
                    latlng = f"{location['lat']},{location['lng']}"
                    for nearby in self._geocode(client, api_key, name, {"latlng": latlng}):
                        gu_names = [w for w in nearby["formatted_address"].split() if w in seoul_districts]
                        if gu_names:
                            break
                if not gu_names:
                    raise ValueError(f"{name} 주소에서 자치구를 찾지 못했습니다: {address}")

                rows.append({
                    "station_name": name,
                    "station_address": address,
                    "station_lat": location["lat"],
                    "station_lng": location["lng"],
                    "district": gu_names[0],
                })
        return pd.DataFrame(rows)

    def _geocode(self, client: httpx.Client, api_key: str, name: str, params: dict) -> list[dict]:
        response = client.get(GEOCODE_URL, params={**params, "language": "ko", "key": api_key})
        # raise_for_status()는 오류 메시지에 키가 든 URL을 남기므로 직접 검사한다
        if response.status_code != 200:
            raise RuntimeError(f"{name} 검색 요청 실패: HTTP {response.status_code}")
        body = response.json()
        if body["status"] != "OK":
            raise ValueError(f"{name} 검색 실패: {body['status']}")
        return body["results"]
