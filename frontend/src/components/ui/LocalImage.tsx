import { useEffect, useRef } from "react";

export function LocalImage({ file, alt }: { file: File; alt: string }) {
  const image = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const element = image.current;
    if (!element) return;
    const url = URL.createObjectURL(file);
    element.src = url;
    return () => {
      element.removeAttribute("src");
      URL.revokeObjectURL(url);
    };
  }, [file]);

  return <img ref={image} alt={alt} className="h-full w-full object-contain" />;
}
