import { useEffect } from 'react';
import { useResetExcelData } from '@/components/excel/store/excelData.store';
import {
  PRODUCT_EXCEL_PREVIEW_HEADER,
  PRODUCT_EXCEL_TABLE_COLUMNS,
  PRODUCT_EXCEL_TEMPLATE_DOWNLOADER,
  PRODUCT_EXCEL_TEMPLATE_UPLOADER,
} from '../../constant/excel.constants';
import { PRODUCT_BULK_EXCEL_TEMPLATE } from '../../constant/bulkTemplate.constant';
import { buildDisclosureGuideSheet } from '../../util/disclosureExcel';
import { ExcelDataPreview, ExcelDownloader, ExcelUploader } from '@/components/excel';

export const ProductBulkUploadLayout = () => {
  const resetExcelData = useResetExcelData();

  // 페이지 언마운트될 때 초기화
  useEffect(() => {
    return () => {
      resetExcelData();
    };
  }, []);

  // 템플릿에서 헤더 이름만 추출
  const templateHeaders = PRODUCT_BULK_EXCEL_TEMPLATE.template.map((item) => item.name);
  // 숫자 서식으로 만들 컬럼 (Product 타입이 number인 필드). 나머지는 텍스트 서식이 된다
  const templateNumericColumns = PRODUCT_BULK_EXCEL_TEMPLATE.template
    .filter((item) => item.numeric)
    .map((item) => item.name);
  // 입력 시트 뒤에 붙는 상품정보고시 코드별 칸 안내
  const templateExtraSheets = [buildDisclosureGuideSheet()];

  return (
    <div className="max-w-[90%] mx-auto space-y-6">
      {/* 헤더 */}
      <div>
        <h1 className="text-3xl font-bold">상품 대량등록</h1>
        <p className="text-muted-foreground">엑셀 파일을 이용하여 여러 상품을 한번에 등록하세요.</p>
      </div>

      {/* 업로드 섹션 */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* 양식 다운로드 */}
        <ExcelDownloader
          excelHeader={PRODUCT_EXCEL_TEMPLATE_DOWNLOADER.excelHeader}
          isTemplateInfo={PRODUCT_EXCEL_TEMPLATE_DOWNLOADER.isTemplateInfo}
          templateInfo={PRODUCT_EXCEL_TEMPLATE_DOWNLOADER.templateInfo}
          templateHeaders={templateHeaders}
          templateNumericColumns={templateNumericColumns}
          templateExtraSheets={templateExtraSheets}
          templateName="상품등록"
        />

        {/* 파일 업로드 */}
        <ExcelUploader
          excelHeader={PRODUCT_EXCEL_TEMPLATE_UPLOADER.excelHeader}
          contentDescription={PRODUCT_EXCEL_TEMPLATE_UPLOADER.contentDescription}
          fileTemplateInfo={PRODUCT_EXCEL_TEMPLATE_UPLOADER.fileTemplateInfo}
          maxRows={PRODUCT_EXCEL_TEMPLATE_UPLOADER.maxRows}
        />
      </div>

      {/* 업로드된 데이터 미리보기 */}
      <ExcelDataPreview
        excelHeader={PRODUCT_EXCEL_PREVIEW_HEADER}
        tableColumns={PRODUCT_EXCEL_TABLE_COLUMNS}
        saveType="PRODUCT"
      />
    </div>
  );
};
