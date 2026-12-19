window.DEMO_ORDERS = [
  { id:'d1', created_at: new Date().toISOString(), customer_name:'أحمد محمد', phone:'01012345678', governorate:'الإسكندرية', address:'سموحة، شارع فوزي معاذ، عمارة 12، الدور 3', product_name:'ترنج بوكس فيت وايد ليج', size:'XL', color:'أسود', unit_price:940, shipping:80, total:1020, commission:120, status:'new' },
  { id:'d2', created_at: new Date(Date.now()-3600e3).toISOString(), customer_name:'محمود سيد', phone:'01198765432', governorate:'القاهرة', address:'مدينة نصر، عباس العقاد، برج 7', product_name:'شروال وايد ليج بنزات', size:'L', color:'بيج', unit_price:560, shipping:80, total:640, commission:110, status:'confirmed' },
  { id:'d3', created_at: new Date(Date.now()-86400e3).toISOString(), customer_name:'كريم علي', phone:'01234567890', governorate:'أسيوط', address:'شارع الجمهورية، أمام مسجد النور', product_name:'شروال سوفت جيب معدن', size:'M', color:'بترولي', unit_price:570, shipping:90, total:660, commission:110, status:'delivered' }
];

window.DEMO_CATS = [
  { id:'c1', name:'ترنجات', slug:'tracksuits', sort:1 },
  { id:'c2', name:'شروال', slug:'shalwar', sort:2 },
  { id:'c3', name:'أحذية', slug:'shoes', sort:3 }
];

window.DEMO_PRODS = [
  { id:'p1', slug:'tracksuit', name:'ترنج بوكس فيت وايد ليج', price:940, commission:120, description:'', colors:[{name:'أسود',hex:'#14181d'}], sizes:['L','XL'], images:['tracksuit-1.jpg'], category_slug:'tracksuits', active:true, sort:1 },
  { id:'p2', slug:'baji', name:'شروال باجي بنزات جيب مكستر', price:600, commission:120, description:'', colors:[], sizes:['M','L'], images:['shalwar-baji-1.jpg'], category_slug:'shalwar', active:true, sort:2 },
  { id:'p3', slug:'soft', name:'شروال سوفت جيب معدن', price:570, commission:110, description:'', colors:[], sizes:['M','L'], images:['shalwar-soft-1.jpg'], category_slug:'shalwar', active:true, sort:3 },
  { id:'p4', slug:'wide', name:'شروال وايد ليج بنزات', price:560, commission:110, description:'', colors:[], sizes:['M','L'], images:['shalwar-wide-1.jpg'], category_slug:'shalwar', active:true, sort:4 }
];
