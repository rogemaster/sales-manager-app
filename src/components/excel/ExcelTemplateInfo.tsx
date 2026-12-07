import { ExcelTemplate } from '@/types/excel.type';
import { describeTemplateRequirement } from './utils/templateRequirement';

export const ExcelTemplateInfo = ({ templateTitle: title, template }: ExcelTemplate) => {
  return (
    <div className="mt-4 text-sm text-muted-foreground">
      <p className="font-medium mb-2">{title}</p>
      {/* 넓은 화면에서는 위→아래로 채운 뒤 오른쪽 단으로 넘어가 양식 컬럼 순서를 그대로 읽게 한다.
          간격을 space-y가 아니라 항목의 mb로 두는 것은 오른쪽 단 첫 항목이 위 여백만큼 밀리지 않게 하기 위해서다. */}
      <ul className="list-disc list-inside md:columns-2 md:gap-x-8">
        {template.length > 0 &&
          template.map((item) => (
            <li key={item.name} className="mb-1 break-inside-avoid">
              {item.name} {describeTemplateRequirement(item)}
            </li>
          ))}
      </ul>
    </div>
  );
};
