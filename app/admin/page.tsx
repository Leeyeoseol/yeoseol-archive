import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AdminRecordEditor } from "@/components/admin-record-editor";
import { getRecords } from "@/lib/records";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const records = await getRecords();
  return (
    <section className="admin-page">
      <div className="admin-heading">
        <div>
          <Link href="/" className="back-link"><ArrowLeft size={15} /> 아카이브</Link>
          <p className="eyebrow">RECORD MANAGEMENT</p>
          <h1>관리자<span className="heading-period">.</span></h1>
        </div>
      </div>
      <AdminRecordEditor records={records} />
    </section>
  );
}
