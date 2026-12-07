import { useState, type ReactNode } from "react";
import { Activity, BookOpen, Images, MessageSquare, ScanLine, Users } from "lucide-react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { dashboard, number, system, useAdmin } from "./adminApi";
import { Empty, Field, Heading, State, Table, cell, field } from "./AdminCommon";

function Chart({ title, children }: { title: string; children: ReactNode }) {
  return <section className="panel min-w-0 space-y-4 p-4 sm:p-5"><h2 className="text-base font-bold">{title}</h2>{children}</section>;
}

export function DashboardPage() {
  const [period, setPeriod] = useState("30d");
  const [mode, setMode] = useState("model");
  const query = useAdmin("dashboard", dashboard, { period, mode: mode || undefined });
  const systemQuery = useAdmin("system", system, { probe: false });
  const names = new Map(systemQuery.data?.official.classes.map(({ key, label }) => [key, label]));
  const data = query.data;
  const cards = data && [
    { label: "Tài khoản", value: data.totalUsers, icon: Users },
    { label: "Ảnh đã lưu", value: data.allSavedImages, icon: Images },
    { label: "Ảnh từ model thật", value: data.byMode.find((item) => item.mode === "model")?.count ?? 0, icon: ScanLine },
    { label: "Ảnh mô phỏng", value: data.byMode.find((item) => item.mode === "mock")?.count ?? 0, icon: Activity },
    { label: "Phản hồi", value: data.totalFeedback, icon: MessageSquare },
    { label: "Mục thư viện", value: data.totalDiseases, icon: BookOpen },
  ];
  const votes = data?.feedbackByCorrectness.map((item) => ({ name: item.isCorrect ? "Được đánh giá đúng" : "Chưa chính xác", count: item.count, correct: item.isCorrect })) ?? [];
  return <>
    <Heading title="Tổng quan quản trị" />
    <State query={query}>{data && <>
      <section aria-label="Toàn thời gian" className="space-y-3">
        <h2 className="text-sm font-semibold text-secondary">Toàn thời gian</h2>
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
          {cards?.map(({ label, value, icon: Icon }) => <div key={label} className="panel flex min-w-0 items-start gap-3 p-3 sm:p-5">
            <span className="hidden rounded-xl bg-mist p-2 text-forest sm:block"><Icon className="size-5" aria-hidden="true" /></span>
            <div className="min-w-0"><p className="text-xs font-semibold text-secondary sm:text-sm">{label}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums sm:text-3xl">{number.format(value)}</p></div>
          </div>)}
        </div>
      </section>
    </>}</State>
    <section className="panel flex flex-wrap items-end gap-3 p-4">
      <div className="w-full min-w-0 sm:w-auto sm:flex-1"><h2 className="font-bold">Hoạt động nhận diện</h2>
        <p className="mt-1 text-xs text-secondary">Theo khoảng ngày UTC và chế độ đã chọn.</p></div>
      <Field label="Khoảng thời gian"><select className={field} value={period} onChange={(event) => setPeriod(event.target.value)}>
        <option value="7d">7 ngày</option><option value="30d">30 ngày</option><option value="90d">90 ngày</option>
      </select></Field>
      <Field label="Chế độ"><select className={field} value={mode} onChange={(event) => setMode(event.target.value)}>
        <option value="model">Model thật</option><option value="mock">Mô phỏng</option><option value="">Tất cả</option>
      </select></Field>
    </section>
    {data && !query.isError && <>
      <p role="status" className="text-sm font-semibold text-secondary">{number.format(data.periodSavedImages)} ảnh đã lưu · {number.format(data.periodBoxes)} bounding box</p>
      {data.periodSavedImages === 0 ? <Empty>Chưa có kết quả đã lưu trong khoảng này.</Empty> : <div className="grid gap-4 xl:grid-cols-2">
        <Chart title="Ảnh đã lưu theo ngày">
          <ResponsiveContainer width="100%" height={230} minWidth={0}>
            <AreaChart data={data.byDay}><CartesianGrid stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="date" tickFormatter={(value: string) => value.slice(5)} minTickGap={24} tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} width={32} />
              <Tooltip labelFormatter={(value) => `Ngày ${String(value)} (UTC)`} /><Area type="monotone" dataKey="count" name="Ảnh đã lưu" stroke="#166534" fill="#dcfce7" isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </Chart>
        <Chart title="Phân bố lớp chính">
          {data.byClass.length === 0 ? <Empty>Chưa có ảnh với lớp chính.</Empty> : <ResponsiveContainer width="100%" height={230} minWidth={0}>
            <BarChart data={data.byClass.map((item) => ({ ...item, name: names.get(item.className) ?? item.className }))}>
              <CartesianGrid stroke="#e2e8f0" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 10 }} /><YAxis width={30} allowDecimals={false} />
              <Tooltip /><Bar dataKey="count" name="Ảnh theo lớp chính" fill="#166534" radius={[5, 5, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>}
        </Chart>
      </div>}
      <div className="grid gap-4 xl:grid-cols-2">
        <Chart title="Phản hồi trong khoảng ngày">
          <p className="text-xs text-secondary">Đánh giá do người dùng gửi trong khoảng đã chọn.</p>
          {votes.length === 0 ? <Empty>Chưa có phản hồi phù hợp.</Empty> : <ResponsiveContainer width="100%" height={188} minWidth={0}>
            <BarChart data={votes} layout="vertical"><XAxis type="number" allowDecimals={false} />
              <YAxis type="category" dataKey="name" width={114} tick={{ fontSize: 10 }} /><Tooltip />
              <Bar dataKey="count" name="Phản hồi" radius={[0, 4, 4, 0]} isAnimationActive={false}>
                {votes.map((vote) => <Cell key={vote.name} fill={vote.correct ? "#166534" : "#b45309"} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>}
        </Chart>
        <Chart title="Các lớp xuất hiện trong vùng phát hiện">
          {data.byDetectionClass.length === 0 ? <Empty>Chưa có bounding box trong các ảnh đã lưu của bộ lọc.</Empty> : <>
            <p className="text-xs text-secondary">Một ảnh có thể có nhiều lớp và nhiều vùng.</p>
            <Table label="Các lớp xuất hiện" headers={["Lớp", "Số ảnh có lớp", "Số box"]}>
              {data.byDetectionClass.map((item) => <tr key={item.className}><th scope="row" className={cell}>{names.get(item.className) ?? item.className}</th>
                <td className={cell}>{item.images}</td><td className={cell}>{item.boxes}</td></tr>)}
            </Table>
          </>}
        </Chart>
      </div>
    </>}
  </>;
}
