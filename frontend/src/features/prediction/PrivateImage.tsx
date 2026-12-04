import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../auth/authContext";
import { getImageUrl } from "../../services/accountService";
import { Button } from "../../components/ui/Button";
import type { ImageDimensions } from "../../components/ui/LocalImage";

export function PrivateImage({ id, alt, className, onDimensions }: {
  id: string; alt: string; className: string; onDimensions?: (size: ImageDimensions) => void;
}) {
  const { session } = useAuth();
  const image = useQuery({
    queryKey: ["private", session?.user.id, "image", id],
    queryFn: ({ signal }) => getImageUrl(id, signal, session?.user.id),
    enabled: !!session, staleTime: 90_000, gcTime: 0, retry: false,
  });
  if (image.data) return <img className={className} src={image.data.url} alt={alt} referrerPolicy="no-referrer"
    onLoad={({ currentTarget }) => onDimensions?.({ width: currentTarget.naturalWidth, height: currentTarget.naturalHeight })} />;
  if (image.isError) return (
    <div className="grid h-full place-items-center">
      <Button type="button" variant="ghost" className="h-auto px-1 text-center text-xs" onClick={() => void image.refetch()}>Tải lại ảnh</Button>
    </div>
  );
  return <div role="status" className="grid h-full place-items-center text-xs text-muted">Đang tải ảnh…</div>;
}
