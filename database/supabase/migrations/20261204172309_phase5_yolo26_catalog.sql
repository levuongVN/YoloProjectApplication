alter table public.predictions
  add column image_width integer,
  add column image_height integer,
  add constraint predictions_detection_dimensions check (
    (image_width is null and image_height is null) or (
      image_width is not null and image_height is not null and
      image_width > 0 and image_height > 0 and image_width::bigint * image_height <= 20000000));

insert into public.diseases (class_name, category, display_name_vi, display_name_en, description,
  symptoms, causes, conditions, treatment, prevention, reference_sources, is_published)
values
  ('leaf_miner', 'pest', 'Sâu vẽ bùa', 'Leaf Miner',
   'Ấu trùng ruồi đục đường hầm trong phiến lá, để lại vệt ngoằn ngoèo sáng màu.',
   array['Quan sát đường hầm trắng uốn lượn và các chấm sẫm bên trong.'],
   array['Ấu trùng ruồi Liriomyza có thể ăn mô giữa hai mặt lá.'],
   array['Theo dõi kỹ lứa trồng cuối mùa và kiểm tra cây giống trước khi trồng.'],
   array['Theo dõi vết mới và bảo tồn thiên địch. Tham khảo khuyến nông nếu vết lan rộng.'],
   array['Kiểm tra đường hầm trên cây giống trước khi đưa vào vườn.'],
   '[{"title":"UC IPM · Tomato leafminers","url":"https://ipm.ucanr.edu/agriculture/tomato/leafminers/"}]', true),
  ('leaf_mold', 'fungal', 'Bệnh mốc lá', 'Leaf Mold',
   'Mặt trên lá có thể vàng nhạt, kèm lớp mốc màu ô liu ở mặt dưới.',
   array['Lật lá phía dưới tán để tìm lớp mốc tương ứng với các mảng vàng.'],
   array['Nấm Passalora fulva gây bệnh mốc lá trên cà chua.'],
   array['Độ ẩm cao và thông gió kém thuận lợi cho bệnh, nhất là trong nhà màng.'],
   array['Tăng thông gió và nhờ cán bộ nông nghiệp xác nhận khi triệu chứng lan rộng.'],
   array['Giữ khoảng cách giữa cây và tưới vào gốc.'],
   '[{"title":"University of Minnesota Extension · Tomato leaf mold","url":"https://extension.umn.edu/agriculture/specialty-crops/vegetable-farming/disease-management/tomato-leaf-mold"}]', true),
  ('mosaic_virus', 'viral', 'Bệnh khảm lá', 'Mosaic Virus',
   'Phiến lá có thể có các mảng xanh nhạt xen xanh đậm. Có thể thấy lá biến dạng.',
   array['Quan sát kiểu khảm và so sánh hình dạng với các lá cùng tuổi.'],
   array['Virus khảm cà chua và một số virus khác có thể tạo triệu chứng tương tự.'],
   array['Một số virus khảm có thể lan khi cây lành tiếp xúc với nhựa cây, tay hoặc dụng cụ nhiễm.'],
   array['Tách cây nghi nhiễm để theo dõi và hỏi cơ quan chuyên môn về xét nghiệm xác nhận.'],
   array['Chọn giống sạch bệnh và vệ sinh tay, dụng cụ trước khi chăm sóc cây khác.'],
   '[{"title":"University of Minnesota Extension · Tomato viruses","url":"https://extension.umn.edu/agriculture/specialty-crops/vegetable-farming/disease-management/tomato-viruses"}]', true),
  ('spider_mites', 'pest', 'Nhện đỏ', 'Spider Mites',
   'Nhện nhỏ chích hút tạo nhiều chấm nhạt trên lá, đôi khi có tơ ở mặt dưới.',
   array['Dùng kính lúp tìm nhện nhỏ, trứng hoặc tơ và quan sát các chấm nhạt li ti.'],
   array['Các loài nhện thuộc họ Tetranychidae có thể gây hại trên lá.'],
   array['Điều kiện nóng, khô và bụi có thể làm quần thể tăng nhanh.'],
   array['Theo dõi mặt dưới lá và bảo tồn thiên địch. Hỏi khuyến nông khi có nhiều lá bị hại.'],
   array['Giữ cây đủ nước, giảm bụi và kiểm tra thường xuyên trong đợt khô nóng.'],
   '[{"title":"UC IPM · Spider mites","url":"https://ipm.ucanr.edu/home-and-landscape/spider-mites/"}]', true)
on conflict (class_name) do nothing;

insert into public.ai_models (model_name, version, task_type, metrics)
values ('YOLO26-M', 'fp32-500087cc5768', 'detection', '{
  "artifact":"YOLO26-M_FP32.onnx","sha256":"500087cc57688606f85bb43ef0a58c0421d6f5211b4fc0c2007c19a18ae75248",
  "precision":"FP32","runtime":"ONNX Runtime CPU","ultralytics":"8.4.202","opset":17,
  "input":{"name":"images","shape":[1,3,640,640]},"output":{"name":"output0","shape":[1,13,8400]},
  "confidenceThreshold":0.50,"nmsIouThreshold":0.50,"maxDetections":300,
  "classes":[
    {"id":0,"original":"Early Blight","key":"early_blight"},
    {"id":1,"original":"Healthy","key":"healthy"},
    {"id":2,"original":"Late Blight","key":"late_blight"},
    {"id":3,"original":"Leaf Miner","key":"leaf_miner"},
    {"id":4,"original":"Leaf Mold","key":"leaf_mold"},
    {"id":5,"original":"Mosaic Virus","key":"mosaic_virus"},
    {"id":6,"original":"Septoria","key":"septoria_leaf_spot"},
    {"id":7,"original":"Spider Mites","key":"spider_mites"},
    {"id":8,"original":"Yellow Leaf Curl Virus","key":"tomato_yellow_leaf_curl_virus"}
  ],
  "evaluation":{"split":"test","trainImages":3431,"validationImages":404,"testImages":404,
    "precision":0.9382,"recall":0.8922,"map50":0.9620,"map50_95":0.8813,
    "source":"https://drive.google.com/drive/folders/191zA9H7iu1pPWKFqBNBvCMmRdyI-ZoxA"}
}')
on conflict (model_name, version) do nothing;
