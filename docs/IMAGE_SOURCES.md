# Nguồn ảnh lá cà chua

Ảnh được lưu trong `frontend/src/assets/photos/`. Các bản dùng trên web được đổi kích thước tối đa 960 px ở cạnh dài và nén JPEG. Thẻ thư viện cắt theo khung hiển thị. Dialog giữ tỷ lệ ảnh gốc và cung cấp nguồn. Các ảnh chỉ phục vụ tra cứu và kiểm tra luồng giao diện. Phase 5 gửi các ảnh này qua ONNX thật trong bộ screenshot và dùng ảnh Validation riêng cho parity. Bbox và nhãn trong ảnh chụp là output của model, có thể khác nhãn nguồn. Các mục catalog mới chưa có ảnh chụp dùng minh họa có nhãn.

| Tệp | Nhãn | Tác giả và nguồn | Giấy phép |
|---|---|---|---|
| `early.jpg` | Early blight | Dwight Sipler · [Early blight on tomato leaves](https://commons.wikimedia.org/wiki/File:Early_blight_on_tomato_leaves_(7871930010).jpg) | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| `late.jpg` | Late blight | Scot Nelson · [Tomato late blight leaf sporulating lesions 1](https://commons.wikimedia.org/wiki/File:Tomato_late_blight_leaf_sporulating_lesions_1_(5816170621).jpg) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `septoria.jpg` | Septoria leaf spot | Wolan268 · [Tomato septoria leaf spot 3047](https://commons.wikimedia.org/wiki/File:Tomato_septoria_leaf_spot_3047.jpg) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `bacterial.jpg` | Bacterial spot | D. Nicotra, F. Ghadamgahi, S. Ghosh, A. Anzalone, G. Dimaria, A. Mosca, M.E. Massimino, R.R. Vetukuri và V. Catara (2024), *Genomic insights and biocontrol potential of ten bacterial strains from the tomato core microbiome*, Frontiers in Plant Science 15, 1437947 · [Ảnh cắt từ hình 8C](https://www.frontiersin.org/journals/plant-science/articles/10.3389/fpls.2024.1437947/full#fig8) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `curl.jpg` | Tomato yellow leaf curl virus | Scot Nelson · [Tomato yellow leaf curl virus](https://www.flickr.com/photos/scotnelson/37088807083) | Public Domain theo trang ảnh |
| `healthy.jpg` | Healthy leaf | Dwight Sipler · [Healthy tomato leaves](https://commons.wikimedia.org/wiki/File:Healthy_tomato_leaves_(7871755330).jpg) | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| `blurry.jpg` | Ảnh chất lượng thấp | Bản dẫn xuất từ ảnh lá khỏe của Dwight Sipler, làm mờ và thu nhỏ còn 420 px | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| `leaf-miner.jpg` | Sâu vẽ bùa trên lá cà chua | N3v3rl4nd · [Leaf-miner-tomato.jpg](https://commons.wikimedia.org/wiki/File:Leaf-miner-tomato.jpg) | Public Domain theo tác giả |
| `leaf-mold.jpg` | Mốc lá trên mặt dưới lá cà chua | Goldlocki · [Passalora fulva trên lá cà chua](https://commons.wikimedia.org/wiki/File:TomateBlattUnterseiteSamtfleckenCladosporiumfulvum.jpg) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| `mosaic-virus.jpg` | Lá cà chua thuộc lớp Tomato mosaic virus | PlantVillage · [Ảnh PSU_CG 2169](https://github.com/spMohanty/PlantVillage-Dataset/blob/master/raw/color/Tomato___Tomato_mosaic_virus/000ec6ea-9063-4c33-8abe-d58ca8a88878___PSU_CG%202169.JPG) · [Thỏa thuận phát hành của bộ ảnh](https://arxiv.org/pdf/1511.08060) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| `spider-mites.jpg` | Ảnh cận cảnh nhện đỏ hai chấm, cây ký chủ chưa xác định | Aleksey Gnilenkov · [Tetranychus urticae](https://commons.wikimedia.org/wiki/File:Tetranychus_urticae_(Koch%2C_1836).jpg) | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| `maple.jpg` | Lá phong, ví dụ ngoài phạm vi | Henrique Pinto · cùng bản JPEG với fixture Phase 7.2.1 · [Maple leaf](https://commons.wikimedia.org/wiki/File:Maple_leaf_(45620667192).jpg) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |

Ảnh đốm vi khuẩn lấy từ lá cà chua có triệu chứng trong nghiên cứu. Ảnh xoăn vàng cho thấy triệu chứng trên cả cây. Các SVG trong `LeafIllustration` vẫn dùng trong phần minh họa và khi chưa có ảnh.

Bốn ảnh Phase 5.1 dùng để tra cứu trong thư viện. Chúng được định hướng theo EXIF nếu có, thu nhỏ khi cạnh dài vượt 960 px và nén lại JPEG. Bản nén giữ nguyên giấy phép của ảnh nguồn. Ảnh nhện đỏ minh họa hình thái loài gây hại.

## Bộ ảnh mẫu Final Product Polish

Ở đợt Final Product Polish, chế độ API có chín ảnh mẫu, gồm bảy ảnh đại diện theo lớp, ảnh lá khỏe đã làm mờ và ảnh lá phong ngoài phạm vi. Mẫu mốc sương đồng thời minh họa kết quả nhiều vùng và nhiều lớp. Thumbnail dùng lazy loading. Tám ảnh tái sử dụng asset đã có, ảnh lá phong thêm 208.057 byte và có SHA-256 `18029d1a79195e1a601a97d865a3da42b7b82d50af41e6485da6ec726175194c`. Chế độ mô phỏng giữ bốn mẫu có kịch bản từ trước.

Ảnh Septoria hiện có là ảnh tham khảo trong thư viện. Lượt chạy ONNX cho một vùng `leaf_miner`, nên ảnh này chưa được chọn làm mẫu đại diện Septoria. Ảnh cận cảnh nhện đỏ tiếp tục minh họa hình thái vì chưa xác định cây ký chủ. Các ảnh trong bộ mẫu dùng để kiểm tra luồng nhận diện. Nhãn nguồn và kết quả từng lần dự đoán có thể khác nhau. [Kết quả chạy ONNX](FINAL_PRODUCT_POLISH.md#bộ-ảnh-mẫu)


## Hai mẫu bổ sung trong Final Defense Closeout

| Tệp | Nhãn nguồn · ID export | Nguồn và tác giả | Giấy phép ảnh trên web |
|---|---|---|---|
| `sample-septoria.jpg` | Tomato Septoria leaf spot · 6 | PlantVillage, Hughes và Salathé · [JR_Sept.L.S 8484](https://github.com/spMohanty/PlantVillage-Dataset/blob/master/raw/color/Tomato___Septoria_leaf_spot/092bc641-e271-4bf6-bbe7-451fd3ffc6f1___JR_Sept.L.S%208484.JPG) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| `sample-spider-mites.jpg` | Tomato spider mites (two-spotted spider mite) · 7 | PlantVillage, Hughes và Salathé · [Com.G_SpM_FL 8584](https://github.com/spMohanty/PlantVillage-Dataset/blob/master/raw/color/Tomato___Spider_mites%20Two-spotted_spider_mite/002835d1-c18e-4471-aa6e-8d8c29585e9b___Com.G_SpM_FL%208584.JPG) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |

Hai ảnh được chọn từ các thư mục cây cà chua đã gán nhãn trong bản phát hành PlantVillage. Bản web nội suy 256 × 256 lên 512 × 512 và nén lại JPEG, giữ CC BY-SA 3.0. Ảnh chỉ dùng minh họa luồng nhận diện. API mode có 11 mẫu, trong đó có ảnh đại diện cho 9/9 lớp. Các ảnh tra cứu Septoria và nhện đỏ cũ giữ nguyên vai trò. [Điều kiện phát hành PlantVillage](https://arxiv.org/pdf/1511.08060) · [Kết quả ONNX và checksum](FINAL_DEFENSE_CLOSEOUT.md#hai-ảnh-mẫu-bổ-sung)
