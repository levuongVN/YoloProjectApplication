import { Bookmark, History, Leaf, MessageSquareText } from "lucide-react";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import leafPhoto from "../../assets/photos/healthy.jpg";
import { Brand } from "../../components/layout/Brand";
import { getDiseasePhoto } from "../disease-library/diseasePhotos";

const benefits = [
  [Bookmark, "Lưu ảnh và kết quả nhận diện"],
  [History, "Theo dõi lịch sử kiểm tra lá"],
  [MessageSquareText, "Góp ý về kết quả nhận diện"],
] as const;

export function AuthLayout({ children }: { children: ReactNode }) {
  const credit = getDiseasePhoto("healthy");
  return (
    <section className="shell py-5 sm:py-10 lg:py-14">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.18 }}
        className="panel mx-auto grid max-w-[68rem] overflow-hidden md:grid-cols-[minmax(0,1fr)_minmax(0,1.04fr)]">
        <aside className="botanical-hero min-w-0 border-b border-green-100 px-5 py-4 sm:px-8 md:border-r md:border-b-0 md:py-8 lg:px-10">
          <div className="hidden md:block"><Brand /></div>
          <p className="flex items-center gap-2 text-sm font-semibold text-forest md:mt-8"><Leaf className="size-4" aria-hidden="true" /> Chăm sóc cây cà chua</p>
          <h2 className="mt-3 hidden max-w-[17ch] text-3xl leading-tight font-bold tracking-tight text-ink md:block lg:text-4xl">Theo dõi sức khỏe lá qua từng lần kiểm tra</h2>
          <ul className="mt-5 hidden space-y-3 md:block">
            {benefits.map(([Icon, label]) => <li key={label} className="flex items-center gap-3 text-sm text-secondary">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/85 text-forest"><Icon className="size-4" aria-hidden="true" /></span>{label}
            </li>)}
          </ul>
          <figure className="mt-6 hidden md:block">
            <img src={leafPhoto} alt="Lá cà chua khỏe mọc trong vườn" width={960} height={643}
              className="aspect-[2/1] w-full rounded-xl object-cover" />
            {credit && <figcaption className="mt-1.5 text-xs text-secondary">
              <a className="underline underline-offset-2" href={credit.source} target="_blank" rel="noreferrer">Ảnh {credit.author} · {credit.license}</a>
            </figcaption>}
          </figure>
        </aside>
        <div className="flex min-w-0 flex-col justify-center p-5 sm:p-8 lg:p-10">{children}</div>
      </motion.div>
    </section>
  );
}
