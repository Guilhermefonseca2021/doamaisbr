import Link from "next/link";
import { CampaignForm } from "@/components/admin/campaign-form";

export default function NewCampaignPage() {
  return (
    <div className="p-6 lg:p-10">
      <div className="mb-6 flex items-center gap-2">
        <Link href="/admin/campanhas" className="text-sm font-bold text-emerald-700 hover:underline">
          ← Campanhas
        </Link>
        <h1 className="text-2xl font-bold">Nova campanha</h1>
      </div>

      <div className="rounded-2xl border border-emerald-950/10 bg-white p-6 lg:p-10 max-w-2xl">
        <CampaignForm />
      </div>
    </div>
  );
}
