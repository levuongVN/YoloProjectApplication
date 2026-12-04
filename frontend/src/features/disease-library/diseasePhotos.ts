import bacterial from "../../assets/photos/bacterial.jpg";
import curl from "../../assets/photos/curl.jpg";
import early from "../../assets/photos/early.jpg";
import healthy from "../../assets/photos/healthy.jpg";
import late from "../../assets/photos/late.jpg";
import leafMiner from "../../assets/photos/leaf-miner.jpg";
import leafMold from "../../assets/photos/leaf-mold.jpg";
import mosaicVirus from "../../assets/photos/mosaic-virus.jpg";
import septoria from "../../assets/photos/septoria.jpg";
import spiderMites from "../../assets/photos/spider-mites.jpg";

const photos: Record<string, { url: string; author: string; license: string; source: string; caption?: string }> = {
  early_blight: { url: early, author: "Dwight Sipler", license: "CC BY 2.0", source: "https://commons.wikimedia.org/wiki/File:Early_blight_on_tomato_leaves_(7871930010).jpg" },
  late_blight: { url: late, author: "Scot Nelson", license: "CC0", source: "https://commons.wikimedia.org/wiki/File:Tomato_late_blight_leaf_sporulating_lesions_1_(5816170621).jpg" },
  septoria_leaf_spot: { url: septoria, author: "Wolan268", license: "CC0", source: "https://commons.wikimedia.org/wiki/File:Tomato_septoria_leaf_spot_3047.jpg" },
  bacterial_spot: { url: bacterial, author: "Nicotra và cộng sự", license: "CC BY 4.0", source: "https://www.frontiersin.org/journals/plant-science/articles/10.3389/fpls.2024.1437947/full#fig8" },
  tomato_yellow_leaf_curl_virus: { url: curl, author: "Scot Nelson", license: "Public Domain", source: "https://www.flickr.com/photos/scotnelson/37088807083" },
  healthy: { url: healthy, author: "Dwight Sipler", license: "CC BY 2.0", source: "https://commons.wikimedia.org/wiki/File:Healthy_tomato_leaves_(7871755330).jpg" },
  leaf_miner: { url: leafMiner, author: "N3v3rl4nd", license: "Public Domain", source: "https://commons.wikimedia.org/wiki/File:Leaf-miner-tomato.jpg" },
  leaf_mold: { url: leafMold, author: "Goldlocki", license: "CC BY-SA 3.0", source: "https://commons.wikimedia.org/wiki/File:TomateBlattUnterseiteSamtfleckenCladosporiumfulvum.jpg" },
  mosaic_virus: { url: mosaicVirus, author: "PlantVillage", license: "CC BY-SA 3.0", caption: "Ảnh lá từ bộ dữ liệu PlantVillage", source: "https://github.com/spMohanty/PlantVillage-Dataset/blob/master/raw/color/Tomato___Tomato_mosaic_virus/000ec6ea-9063-4c33-8abe-d58ca8a88878___PSU_CG%202169.JPG" },
  spider_mites: { url: spiderMites, author: "Aleksey Gnilenkov", license: "CC BY 2.0", caption: "Ảnh cận cảnh nhện đỏ hai chấm", source: "https://commons.wikimedia.org/wiki/File:Tetranychus_urticae_(Koch%2C_1836).jpg" },
};

export function getDiseasePhoto(className: string) {
  const key = className.toLowerCase().replace(/^tomato___/, "");
  return Object.hasOwn(photos, key) ? photos[key] : undefined;
}
