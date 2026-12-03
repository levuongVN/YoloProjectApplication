import { Leaf } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/Button";

export function NotFoundPage() {
  return (
    <section className="workbench py-12">
      <div className="panel space-y-4 p-8 text-center">
        <span className="icon-tile mx-auto"><Leaf className="size-5" aria-hidden="true" /></span>
        <h1 className="page-title">Không tìm thấy trang này</h1>
        <Button asChild><Link to="/">Về trang chủ</Link></Button>
      </div>
    </section>
  );
}

