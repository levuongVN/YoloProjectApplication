import bacterial from "../../assets/photos/bacterial.jpg";
import curl from "../../assets/photos/curl.jpg";
import early from "../../assets/photos/early.jpg";
import healthy from "../../assets/photos/healthy.jpg";
import late from "../../assets/photos/late.jpg";
import septoria from "../../assets/photos/septoria.jpg";

const photos: Record<string, { url: string; author: string; license: string; source: string }> = {
  early_blight: { url: early, author: "Dwight Sipler", license: "CC BY 2.0", source: "https://commons.wikimedia.org/wiki/File:Early_blight_on_tomato_leaves_(7871930010).jpg" },
  late_blight: { url: late, author: "Scot Nelson", license: "CC0", source: "https://commons.wikimedia.org/wiki/File:Tomato_late_blight_leaf_sporulating_lesions_1_(5816170621).jpg" },
  septoria_leaf_spot: { url: septoria, author: "Wolan268", license: "CC0", source: "https://commons.wikimedia.org/wiki/File:Tomato_septoria_leaf_spot_3047.jpg" },
  bacterial_spot: { url: bacterial, author: "Nicotra và cộng sự", license: "CC BY 4.0", source: "https://www.frontiersin.org/journals/plant-science/articles/10.3389/fpls.2024.1437947/full#fig8" },
  tomato_yellow_leaf_curl_virus: { url: curl, author: "Scot Nelson", license: "Public Domain", source: "https://www.flickr.com/photos/scotnelson/37088807083" },
  healthy: { url: healthy, author: "Dwight Sipler", license: "CC BY 2.0", source: "https://commons.wikimedia.org/wiki/File:Healthy_tomato_leaves_(7871755330).jpg" },
};

export function getDiseasePhoto(className: string) {
  const key = className.toLowerCase().replace(/^tomato___/, "");
  return Object.hasOwn(photos, key) ? photos[key] : undefined;
}
