import { BookOpen, ExternalLink } from "lucide-react";
import { Tabs } from "radix-ui";
import type { DiseaseInfo } from "../../features/disease-library/catalog";

const tabs = [
  ["overview", "Tổng quan"], ["symptoms", "Triệu chứng"], ["causes", "Nguyên nhân & điều kiện"],
  ["treatment", "Hướng xử lý"], ["prevention", "Phòng ngừa"], ["references", "Nguồn tham khảo"],
] as const;

function Entries({ items }: { items: string[] }) {
  return items.length ? (
    <ul className="list-disc space-y-2 pl-5 marker:text-forest">
      {items.map((item, index) => <li key={index}>{item}</li>)}
    </ul>
  ) : <p className="text-muted">Chưa có nội dung cho mục này.</p>;
}

export function DiseaseKnowledgeTabs({ disease, conditions, value, onValueChange }: {
  disease: DiseaseInfo; conditions?: string[];
  value?: string; onValueChange?: (value: string) => void;
}) {
  return (
    <section>
      <h2 className="flex items-center gap-2 px-5 pt-5 text-lg font-bold">
        <BookOpen className="size-5 text-forest" aria-hidden="true" />Thông tin tham khảo
      </h2>
      <Tabs.Root defaultValue="overview" value={value} onValueChange={onValueChange} className="mt-3 min-w-0">
        <Tabs.List aria-label="Thông tin bệnh" className="flex flex-nowrap gap-x-1 overflow-x-auto overscroll-x-contain border-b border-line px-3 sm:px-4">
          {tabs.map(([value, label]) => (
            <Tabs.Trigger key={value} value={value}
              className="min-h-11 shrink-0 rounded-t-lg border-b-2 border-transparent px-2.5 text-sm font-semibold whitespace-nowrap text-secondary transition-colors hover:bg-paper focus-visible:outline-offset-[-3px] data-[state=active]:border-forest data-[state=active]:bg-mist data-[state=active]:text-forest">
              {label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        <div className="min-h-28 px-5 py-4 text-sm leading-7 text-secondary [&_[role=tabpanel]]:animate-[reveal-content_.16s_ease-out]">
          <Tabs.Content value="overview"><p>{disease.description}</p></Tabs.Content>
          <Tabs.Content value="symptoms"><Entries items={disease.symptoms} /></Tabs.Content>
          <Tabs.Content value="causes" className={conditions?.length ? "grid gap-5 sm:grid-cols-2" : undefined}>
            <div><h3 className="mb-1 font-semibold text-ink">Nguyên nhân</h3><Entries items={disease.causes} /></div>
            {conditions?.length ? <div><h3 className="mb-1 font-semibold text-ink">Điều kiện phát sinh</h3><Entries items={conditions} /></div> : null}
          </Tabs.Content>
          <Tabs.Content value="treatment"><Entries items={disease.treatment} /></Tabs.Content>
          <Tabs.Content value="prevention"><Entries items={disease.prevention} /></Tabs.Content>
          <Tabs.Content value="references">
            {disease.referenceSources.length ? (
              <ul className="space-y-2">
                {disease.referenceSources.map((source, index) => (
                  <li key={index}><a className="inline-flex items-center gap-2 rounded-lg bg-mist px-3 py-2 font-semibold text-forest underline decoration-green-400 underline-offset-3" href={source.url} target="_blank" rel="noreferrer"><ExternalLink className="size-4 shrink-0" aria-hidden="true" />{source.title}</a></li>
                ))}
              </ul>
            ) : <p className="text-muted">Chưa có nguồn tham khảo trong dữ liệu này.</p>}
          </Tabs.Content>
        </div>
      </Tabs.Root>
    </section>
  );
}
