import { Switch } from "@/components/ui/switch";

export type SettingKey = "signup" | "maintenance" | "emailAlert";

const items: { key: SettingKey; label: string; description: string }[] = [
  { key: "signup", label: "가입 허용", description: "새 사용자가 회원가입할 수 있어요." },
  { key: "maintenance", label: "점검 모드", description: "켜면 관리자 외에는 서비스를 쓸 수 없어요." },
  { key: "emailAlert", label: "이메일 알림", description: "새 신고가 들어오면 이메일로 알려 드려요." },
];

export function Settings({
  values,
  onChange,
}: {
  values: Record<SettingKey, boolean>;
  onChange: (key: SettingKey, label: string, on: boolean) => void;
}) {
  return (
    <ul className="flex flex-col rounded-lg border">
      {items.map(({ key, label, description }) => (
        <li key={key} className="flex items-center justify-between gap-4 border-b px-4 py-3 last:border-b-0">
          <label htmlFor={key} className="flex flex-col gap-0.5">
            <span className="font-medium">{label}</span>
            <span className="text-sm text-muted-foreground">{description}</span>
          </label>
          <Switch
            id={key}
            className="shadow-none"
            checked={values[key]}
            onCheckedChange={(on) => onChange(key, label, on)}
          />
        </li>
      ))}
    </ul>
  );
}
