import { useEffect, useRef } from "react";

export type ImageDimensions = { width: number; height: number };

export function LocalImage({ file, alt, onDimensions, onInvalid }: {
  file: File;
  alt: string;
  onDimensions?: (dimensions: ImageDimensions, image: HTMLImageElement) => void;
  onInvalid?: () => void;
}) {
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

  return <img ref={image} alt={alt} className="h-full w-full object-contain"
    onLoad={({ currentTarget }) => {
      if (currentTarget.naturalWidth && currentTarget.naturalHeight)
        onDimensions?.({ width: currentTarget.naturalWidth, height: currentTarget.naturalHeight }, currentTarget);
    }}
    onError={onInvalid} />;
}
