import { Info } from 'lucide-react';
import { PythagoreTriangle } from './PythagoreHypotenuseContent';

const topic = 'Toán · Bài toán thực tế';

const photos = [
  {file:'monitor.jpg',alt:'Màn hình máy tính có vùng hiển thị hình chữ nhật',author:'Zzubnik',source:'Computer_monitor.jpg',license:'Phạm vi công cộng'},
  {file:'ladder.jpg',alt:'Chiếc thang tựa nghiêng vào tường cạnh cửa sổ',author:'Eli Pousson / Baltimore Heritage',source:'Ladder_leaning_against_the_wall,_Peabody_Institute,_1_E._Mount_Vernon_Place,_Baltimore,_MD_21202_(39542915101).jpg',license:'CC0 1.0',licenseUrl:'https://creativecommons.org/publicdomain/zero/1.0/'},
  {file:'field.jpg',alt:'Sân bóng đá hình chữ nhật tại sân vận động',author:'Lawrie Cate',source:'Football_field_wide_angle.jpg',license:'CC BY 2.0',licenseUrl:'https://creativecommons.org/licenses/by/2.0/'},
  {file:'ramp.jpg',alt:'Đường dốc dẫn tới lối vào thư viện có lan can',author:'© BrokenSphere / Wikimedia Commons',source:'SSF_Main_Library_wheelchair_ramp_2.JPG',license:'CC BY-SA 3.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/3.0/'},
  {file:'mast.jpg',alt:'Cột ăng-ten thẳng đứng được giữ bởi các dây neo nghiêng',author:'FCC',source:'Guywire.jpg',license:'Phạm vi công cộng (Hoa Kỳ)'},
];

export const realWorldExercises = [
  {topic, type:'short_answer', question:'Một màn hình máy tính có vùng hiển thị hình chữ nhật rộng 48 cm và cao 36 cm. Tính độ dài đường chéo của vùng hiển thị theo cm. Chỉ nhập số.',
    correct:'60', alternatives:[], answerKind:'number',
    explanation:'Hai cạnh liền kề của vùng hiển thị tạo góc vuông. Đường chéo là cạnh huyền, có độ dài √(48² + 36²) = √(2304 + 1296) = 60 cm.', followUp:'Tại sao kích thước đường chéo của màn hình lớn hơn cả chiều rộng lẫn chiều cao?'},
  {topic, type:'short_answer', question:'Một chiếc thang thẳng dài 6,5 m tựa vào tường thẳng đứng. Chân thang cách chân tường 2,5 m theo phương ngang. Giả sử nền nhà nằm ngang, đầu thang ở độ cao bao nhiêu mét so với nền? Chỉ nhập số.',
    correct:'6', alternatives:[], answerKind:'number',
    explanation:'Tường và nền tạo góc vuông. Thang là cạnh huyền, nên bình phương độ cao bằng 6,5² − 2,5² = 42,25 − 6,25 = 36. Độ cao bằng √36 = 6 m.', followUp:'Trong mô hình này, cạnh nào là cạnh huyền và vì sao?'},
  {topic, type:'short_answer', question:'Một sân bóng hình chữ nhật dài 96 m và rộng 72 m. Từ một góc sân tới góc đối diện, một người có thể đi theo hai cạnh liền kề hoặc đi thẳng theo đường chéo. Đi theo đường chéo ngắn hơn bao nhiêu mét? Chỉ nhập số.',
    correct:'48', alternatives:[], answerKind:'number',
    explanation:'Đi theo hai cạnh có độ dài 96 + 72 = 168 m. Đường chéo dài √(96² + 72²) = √14400 = 120 m. Quãng đường tiết kiệm được là 168 − 120 = 48 m.', followUp:'Vì sao đi chéo trên mặt sân là đường ngắn nhất giữa hai góc đối diện?'},
  {topic, question:'Một đoạn đường dốc thẳng nối mặt đất nằm ngang với một sàn cao 0,6 m. Khoảng cách theo phương ngang giữa hai đầu đoạn dốc là 7,2 m. Độ dài của mặt dốc gần bằng bao nhiêu mét, làm tròn đến hàng phần trăm?',
    options:['6,60 m','7,18 m','7,22 m','7,80 m'], correct:'C',
    explanation:'Chiều cao 0,6 m vuông góc khoảng cách ngang 7,2 m. Mặt dốc là cạnh huyền, dài √(7,2² + 0,6²) = √52,2 m ≈ 7,224956 m. Làm tròn đến hàng phần trăm được 7,22 m.', followUp:'Vì sao chiều dài mặt dốc không thể bằng chiều dài theo phương ngang?'},
  {topic, type:'short_answer', question:'Một cột thẳng đứng trên nền đất nằm ngang được giữ bởi hai dây neo thẳng, nối cùng một điểm trên cột với hai điểm neo ở mặt đất. Dây thứ nhất dài 15 m, điểm neo thứ nhất cách chân cột 9 m. Điểm neo thứ hai cách chân cột 16 m. Tính tổng chiều dài hai dây neo theo mét. Chỉ nhập số.',
    correct:'35', alternatives:[], answerKind:'number',
    explanation:'Dây thứ nhất là cạnh huyền của một tam giác vuông. Độ cao điểm gắn dây bằng √(15² − 9²) = 12 m. Dây thứ hai dài √(12² + 16²) = 20 m. Tổng chiều dài là 15 + 20 = 35 m.', followUp:'Vì sao phải tính độ cao của điểm gắn dây trước khi tính dây thứ hai?'},
];

export function RealWorldTheory() {
  return <div className="space-y-4">
    <p>Ở mục tiêu 9, bạn đã dùng định lí Pythagore để tìm đoạn thẳng trong các hình hình học. Bây giờ hãy tự nhận ra tam giác vuông trong các tình huống thực tế.</p>
    <div className="grid items-center gap-3 rounded-xl border border-violet-200 bg-violet-50 p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <PythagoreTriangle a={3} b={4} verticalLabel="h" horizontalLabel="d" hypotenuseLabel="L"/>
      <div className="space-y-2">
        <h4 className="font-bold text-violet-900">Mô hình hóa một tình huống</h4>
        <p className="text-sm">Chiều cao h vuông góc với khoảng cách ngang d. Đoạn nối nghiêng L là cạnh huyền.</p>
        <p className="font-bold text-violet-800">L² = h² + d²</p>
        <p className="text-sm">Tùy đại lượng cần tìm, dùng tổng hoặc hiệu hai bình phương rồi lấy căn.</p>
      </div>
    </div>
    <ol className="list-decimal space-y-1 pl-5 text-sm">
      <li>Đọc đề, xác định đại lượng đã biết và cần tìm.</li>
      <li>Phác họa tam giác vuông, đánh dấu góc vuông và ghi đúng các độ dài.</li>
      <li>Đổi về cùng đơn vị, chọn hệ thức và tính kết quả. Với bài nhiều bước, tìm đại lượng trung gian trước.</li>
      <li>Kiểm tra độ hợp lý, ghi đơn vị và làm tròn nếu đề yêu cầu.</li>
    </ol>
    <p className="rounded-xl border border-teal-200 bg-teal-50 p-3 text-sm text-teal-900">Các ảnh minh họa là ảnh chụp từ thực tế. Số liệu trong mỗi đề được giả định để luyện tập. Hãy vẽ sơ đồ và trình bày phép tính trước khi nhập đáp số.</p>
  </div>;
}

export function RealWorldExerciseFigure({index}:{index:number}) {
  const photo=photos[index];
  if (!photo) return null;
  return <figure className="mx-auto w-full max-w-lg overflow-hidden rounded-xl border border-indigo-100 bg-slate-50">
    <img src={'/assets/pythagore/'+photo.file} alt={photo.alt} loading="lazy" decoding="async" className="mx-auto max-h-64 w-full object-contain"/>
    <figcaption className="px-2.5 py-1.5 text-xs leading-relaxed text-slate-500">
      <details>
        <summary className="ml-auto flex w-fit cursor-pointer list-none items-center gap-1 rounded px-1 py-0.5 hover:text-violet-700 focus-visible:outline focus-visible:outline-violet-500 [&::-webkit-details-marker]:hidden">
          <Info size={13} aria-hidden="true"/> Nguồn ảnh
        </summary>
        <div className="mt-1.5 space-y-1 rounded-lg border border-indigo-100 bg-white p-2.5 text-left">
          <p className="font-medium text-slate-700">{photo.author}</p>
          <p className="break-words">
            <a href={'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(photo.source)} target="_blank" rel="noreferrer" className="underline hover:text-violet-700">{photo.source.replaceAll('_',' ')}</a>
          </p>
          <p>{photo.licenseUrl ? <a href={photo.licenseUrl} target="_blank" rel="noreferrer" className="underline hover:text-violet-700">{photo.license}</a> : photo.license}</p>
          {photo.license.startsWith('CC BY') && <p>Đã thu nhỏ ảnh.</p>}
        </div>
      </details>
    </figcaption>
  </figure>;
}
