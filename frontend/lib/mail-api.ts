// 관리자 메일함 API 계약 (backend/mail/model/*.py 와 같은 필드명)

export type MailSummary = {
  uid: string;
  sender: string;
  subject: string;
  date: string; // ISO 8601, 모르면 빈 문자열
};

export type MailPage = {
  page: number;
  page_size: number;
  total: number;
  mails: MailSummary[];
};

export type MailDetail = {
  uid: string;
  sender: string;
  to: string;
  subject: string;
  date: string;
  content: string;
  attachments: string[];
};

export type MailDraft = {
  to: string;
  subject: string;
  content: string;
};
