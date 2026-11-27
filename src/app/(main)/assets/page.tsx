import PageHeader from "@/components/PageHeader";
import AssetFilters from "@/components/assets/AssetFilters";
import AssetList from "@/components/assets/AssetList";
import { requireUser } from "@/lib/auth";
import { assetYears, listAssets, starredAssets } from "@/lib/assets";
import { ASSET_TYPES } from "@/lib/content-options";
import { listServices } from "@/lib/contents";
import { todayStr } from "@/lib/dates";

export default async function AssetsPage({ searchParams }: PageProps<"/assets">) {
  await requireUser();
  const params = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

  const services = listServices();
  const years = assetYears();
  const q = one(params.q).trim().slice(0, 100);
  const filtered = Boolean(one(params.service) || one(params.type) || one(params.year) || q);

  const assets = listAssets({
    serviceId: services.find((s) => String(s.id) === one(params.service))?.id ?? null,
    type: one(params.type) in ASSET_TYPES ? one(params.type) : null,
    year: years.find((y) => String(y) === one(params.year)) ?? null,
    q,
  });

  return (
    <>
      <PageHeader title="🗂 자료실" description="파일은 구글 드라이브에 두고, 여기서는 링크로 빠르게 찾아요." />

      <div className="mb-4">
        <AssetFilters services={services} years={years} />
      </div>

      <AssetList
        assets={assets}
        starred={starredAssets()}
        services={services}
        thisYear={Number(todayStr().slice(0, 4))}
        emptyText={filtered ? "조건에 맞는 자료가 없어요." : "아직 등록된 자료가 없어요. [+ 자료 추가]로 드라이브 링크를 넣어보세요."}
      />
    </>
  );
}
