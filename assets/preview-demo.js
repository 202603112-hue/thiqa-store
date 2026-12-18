window.DEMO_ORDERS = [
  { id:'d1', created_at: new Date().toISOString(), customer_name:'أحمد محمد', phone:'01012345678', governorate:'الإسكندرية', address:'سموحة، شارع فوزي معاذ، عمارة 12، الدور 3', product_name:'ترنج بوكس فيت وايد ليج', size:'XL', color:'أسود', unit_price:940, shipping:80, total:1020, commission:120, status:'new' },
  { id:'d2', created_at: new Date(Date.now()-3600e3).toISOString(), customer_name:'محمود سيد', phone:'01198765432', governorate:'القاهرة', address:'مدينة نصر، عباس العقاد، برج 7', product_name:'شروال وايد ليج بنزات', size:'L', color:'بيج', unit_price:560, shipping:80, total:640, commission:110, status:'confirmed' },
  { id:'d3', created_at: new Date(Date.now()-86400e3).toISOString(), customer_name:'كريم علي', phone:'01234567890', governorate:'أسيوط', address:'شارع الجمهورية، أمام مسجد النور', product_name:'شروال سوفت جيب معدن', size:'M', color:'بترولي', unit_price:570, shipping:90, total:660, commission:110, status:'delivered' }
];
