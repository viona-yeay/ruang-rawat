<?php

namespace App\Services;

use RuntimeException;
use ZipArchive;

class SimpleXlsxBuilder
{
    /**
     * Build a portable OOXML .xlsx file on disk and return its absolute temp path.
     *
     * @param  list<string>  $headers
     * @param  list<list<string>>  $rows
     */
    public function build(string $sheetName, array $headers, array $rows): string
    {
        $baseTemp = tempnam(sys_get_temp_dir(), 'rr_xlsx_');

        if ($baseTemp === false) {
            throw new RuntimeException('Gagal membuat berkas sementara untuk ekspor Excel.');
        }

        $xlsxPath = $baseTemp.'.xlsx';
        @unlink($baseTemp);

        $zip = new ZipArchive;
        $opened = $zip->open($xlsxPath, ZipArchive::CREATE | ZipArchive::OVERWRITE);

        if ($opened !== true) {
            throw new RuntimeException('Gagal membuka arsip Excel untuk penulisan ekspor.');
        }

        $safeSheetName = $this->sanitizeSheetName($sheetName);

        $zip->addFromString('[Content_Types].xml', $this->contentTypesXml());
        $zip->addFromString('_rels/.rels', $this->rootRelsXml());
        $zip->addFromString('xl/_rels/workbook.xml.rels', $this->workbookRelsXml());
        $zip->addFromString('xl/workbook.xml', $this->workbookXml($safeSheetName));
        $zip->addFromString('xl/styles.xml', $this->stylesXml());
        $zip->addFromString('xl/worksheets/sheet1.xml', $this->worksheetXml($headers, $rows));

        if (! $zip->close()) {
            @unlink($xlsxPath);
            throw new RuntimeException('Gagal menutup berkas ekspor Excel.');
        }

        return $xlsxPath;
    }

    private function sanitizeSheetName(string $name): string
    {
        $cleaned = preg_replace('/[\\\\:\\/\\*\\?\\[\\]]+/', ' ', trim($name)) ?? 'Laporan';
        $truncated = mb_substr($cleaned !== '' ? $cleaned : 'Laporan', 0, 31);

        return $this->escapeXml($truncated);
    }

    private function escapeXml(string $value): string
    {
        $stripped = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F]/u', '', $value) ?? '';

        return htmlspecialchars($stripped, ENT_XML1 | ENT_QUOTES, 'UTF-8');
    }

    private function columnLetter(int $index): string
    {
        $letter = '';
        $n = $index + 1;

        while ($n > 0) {
            $modulo = ($n - 1) % 26;
            $letter = chr(65 + $modulo).$letter;
            $n = intdiv($n - 1, 26);
        }

        return $letter;
    }

    private function contentTypesXml(): string
    {
        return <<<'XML'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
    <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
    <Default Extension="xml" ContentType="application/xml"/>
    <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
    <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
    <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>
XML;
    }

    private function rootRelsXml(): string
    {
        return <<<'XML'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
    <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>
XML;
    }

    private function workbookRelsXml(): string
    {
        return <<<'XML'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
    <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
    <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>
XML;
    }

    private function workbookXml(string $escapedSheetName): string
    {
        return <<<XML
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
    <sheets>
        <sheet name="{$escapedSheetName}" sheetId="1" r:id="rId1"/>
    </sheets>
</workbook>
XML;
    }

    private function stylesXml(): string
    {
        return <<<'XML'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
    <fonts count="2">
        <font>
            <sz val="10"/>
            <color rgb="FF17252C"/>
            <name val="Calibri"/>
        </font>
        <font>
            <b/>
            <sz val="10"/>
            <color rgb="FFFFFFFF"/>
            <name val="Calibri"/>
        </font>
    </fonts>
    <fills count="3">
        <fill><patternFill patternType="none"/></fill>
        <fill><patternFill patternType="gray125"/></fill>
        <fill><patternFill patternType="solid"><fgColor rgb="FF176C74"/></patternFill></fill>
    </fills>
    <borders count="2">
        <border><left/><right/><top/><bottom/><diagonal/></border>
        <border>
            <left style="thin"><color rgb="FFD6E1E4"/></left>
            <right style="thin"><color rgb="FFD6E1E4"/></right>
            <top style="thin"><color rgb="FFD6E1E4"/></top>
            <bottom style="thin"><color rgb="FFD6E1E4"/></bottom>
            <diagonal/>
        </border>
    </borders>
    <cellStyleXfs count="1">
        <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
    </cellStyleXfs>
    <cellXfs count="3">
        <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
        <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
            <alignment horizontal="left" vertical="center" wrapText="1"/>
        </xf>
        <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1">
            <alignment horizontal="left" vertical="top" wrapText="1"/>
        </xf>
    </cellXfs>
</styleSheet>
XML;
    }

    /**
     * @param  list<string>  $headers
     * @param  list<list<string>>  $rows
     */
    private function worksheetXml(array $headers, array $rows): string
    {
        $colCount = count($headers);
        $widths = [];

        for ($c = 0; $c < $colCount; $c++) {
            $maxLen = mb_strlen($headers[$c]);

            foreach ($rows as $row) {
                $cellVal = $row[$c] ?? '';
                $len = mb_strlen($cellVal);

                if ($len > $maxLen) {
                    $maxLen = $len;
                }
            }

            $widths[$c] = min(44, max(12, $maxLen + 3));
        }

        $colsXml = '<cols>';
        for ($c = 0; $c < $colCount; $c++) {
            $colNum = $c + 1;
            $colsXml .= "<col min=\"{$colNum}\" max=\"{$colNum}\" width=\"{$widths[$c]}\" customWidth=\"1\"/>";
        }
        $colsXml .= '</cols>';

        $sheetData = '<sheetData>';
        $sheetData .= $this->buildRowXml(1, $headers, 1);

        $rowNum = 2;
        foreach ($rows as $row) {
            $sheetData .= $this->buildRowXml($rowNum, $row, 2);
            $rowNum++;
        }

        $sheetData .= '</sheetData>';

        return <<<XML
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
    <sheetViews>
        <sheetView tabSelected="1" workbookViewId="0">
            <pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>
        </sheetView>
    </sheetViews>
    {$colsXml}
    {$sheetData}
</worksheet>
XML;
    }

    /**
     * @param  list<string>  $cells
     */
    private function buildRowXml(int $rowNumber, array $cells, int $styleIndex): string
    {
        $xml = "<row r=\"{$rowNumber}\">";

        foreach ($cells as $colIndex => $cellValue) {
            $ref = $this->columnLetter($colIndex).$rowNumber;
            $escaped = $this->escapeXml($cellValue);
            $xml .= "<c r=\"{$ref}\" t=\"inlineStr\" s=\"{$styleIndex}\"><is><t xml:space=\"preserve\">{$escaped}</t></is></c>";
        }

        $xml .= '</row>';

        return $xml;
    }
}
