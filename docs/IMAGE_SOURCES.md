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

Ảnh đốm vi khuẩn lấy từ lá cà chua có triệu chứng trong nghiên cứu. Ảnh xoăn vàng cho thấy triệu chứng trên cả cây. Các SVG trong `LeafIllustration` vẫn dùng trong phần minh họa và khi chưa có ảnh.
