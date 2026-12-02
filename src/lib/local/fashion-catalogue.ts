import type {Category, MenuItem} from '../../../shared/types.js';

export const fashionCategories: Category[] = [
  {id:'tops',name:'Tops',nameSi:'උඩු ඇඳුම්',icon:'package'},
  {id:'dresses',name:'Dresses',nameSi:'ගවුම්',icon:'grid'},
  {id:'bottoms',name:'Bottoms',nameSi:'කලිසම්',icon:'package'},
  {id:'occasion',name:'Occasion wear',nameSi:'උත්සව ඇඳුම්',icon:'leaf'},
  {id:'kids',name:'Kids',nameSi:'ළමා ඇඳුම්',icon:'grid'},
  {id:'accessories',name:'Accessories',nameSi:'උපාංග',icon:'package'},
];

const rows = [
  ['Linen Resort Shirt','Relaxed button-down in breathable linen.','tops','LIN-10','M','Sand',349000,210000,'linen-shirt',18],
  ['Linen Resort Shirt','Relaxed button-down in breathable linen.','tops','LIN-10','L','Sand',349000,210000,'linen-shirt',9],
  ['Cotton Everyday Tee','Soft combed cotton with a relaxed crew neckline.','tops','TEE-02','S','Cream',149000,84000,'tee',23],
  ['Cotton Everyday Tee','Soft combed cotton with a relaxed crew neckline.','tops','TEE-02','M','Cream',149000,84000,'tee',11],
  ['Textured Polo','A lightweight knit with a clean three-button placket.','tops','POL-04','L','Sage',229000,132000,'polo',8],
  ['Studio Midi Dress','Easy drape with a fitted waist and midi hem.','dresses','DRS-05','M','Terracotta',525000,315000,'dress',7],
  ['Studio Midi Dress','Easy drape with a fitted waist and midi hem.','dresses','DRS-05','L','Terracotta',525000,315000,'dress',3],
  ['Classic Straight Denim','Mid-rise denim with a straight leg.','bottoms','DEN-01','30','Indigo',445000,250000,'denim',13],
  ['Classic Straight Denim','Mid-rise denim with a straight leg.','bottoms','DEN-01','32','Indigo',445000,250000,'denim',6],
  ['Tailored Wide-Leg Trouser','Soft twill with front pleats.','bottoms','TRS-07','M','Stone',399000,245000,'trousers',10],
  ['Woven Occasion Saree','Lightweight woven saree with a finished border.','occasion','SAR-03','One size','Rose',645000,399000,'saree',6],
  ['Classic Cotton Kurta','Straight-cut kurta with a collarless neckline.','occasion','KUR-08','L','Ivory',425000,258000,'kurta',5],
  ['Kids Cotton Set','A lightweight two-piece set for everyday wear.','kids','KID-02','5–6 years','Ochre',259000,152000,'kids-set',8],
  ['Structured Everyday Tote','A roomy tote with a structured silhouette.','accessories','BAG-03','One size','Chestnut',349000,207000,'bag',9],
  ['Soft Woven Scarf','Lightweight woven scarf that folds down neatly.','accessories','SCF-04','One size','Rose',149000,72000,'scarf',14],
  ['Classic Buckle Belt','Slim belt with a simple warm metal buckle.','accessories','BLT-08','M','Tan',179000,93000,'belt',12],
] as const;

export const fashionProducts: {item: MenuItem; quantity: number}[] = rows.map(([name, description, categoryId, styleCode, size, color, price, cost, image, quantity], index) => ({
  item: {
    id: 'fashion-' + (index + 1),
    name, nameSi: name, description, categoryId, styleCode, size, color, brand: 'Saluwa',
    price, wholesalePrice: Math.round(price * .9), cost, saleUnit: 'pcs',
    image: '/images/fashion/' + image + '.jpg',
    barcode: '479590200' + String(index + 1).padStart(4, '0'),
    sku: 'SF-' + styleCode + '-' + (index + 1),
    available: true, stockMode: 'prepared', reorderLevel: 5, preparationMinutes: 0,
  },
  quantity,
}));
