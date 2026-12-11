@php
    $brandLogoSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="28" height="28"><path fill="#183842" d="M 128 30 L 40 80.81 V 172 L 81.57 196 V 104.81 L 128 78 L 169.57 102 V 54 L 128 30 Z"/><path fill="#177E86" d="M 102 134 L 128 149.01 L 216 98.2 V 175.19 L 128 226 L 102 210.99 V 134 Z"/></svg>';
    $brandLogoUri = 'data:image/svg+xml;base64,' . base64_encode($brandLogoSvg);
@endphp
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Laporan Kerusakan Fasilitas — RuangRawat</title>
    <style>
        @page {
            margin: 12mm 10mm;
        }
        body {
            font-family: "DejaVu Sans", sans-serif;
            font-size: 9px;
            color: #17252c;
            margin: 0;
        }
        .header {
            border-bottom: 2px solid #177e86;
            padding-bottom: 8px;
            margin-bottom: 10px;
        }
        .header-table {
            width: 100%;
            border-collapse: collapse;
        }
        .header-table td {
            border: 0;
            padding: 0;
            background: transparent;
            vertical-align: middle;
        }
        .brand {
            font-size: 15px;
            font-weight: 700;
            color: #183842;
            margin: 0;
        }
        .subtitle {
            font-size: 9.5px;
            color: #475d64;
            margin: 2px 0 0;
        }
        .meta {
            margin-top: 6px;
            font-size: 8.5px;
            color: #566b72;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            table-layout: fixed;
        }
        th {
            background-color: #176c74;
            color: #ffffff;
            text-align: left;
            font-weight: 700;
            padding: 6px 5px;
            border: 1px solid #145b62;
            font-size: 8.2px;
        }
        td {
            padding: 5px;
            border: 1px solid #d6e1e4;
            vertical-align: top;
            word-wrap: break-word;
            font-size: 8.2px;
        }
        tr:nth-child(even) td {
            background-color: #f7fafb;
        }
        .code {
            font-weight: 700;
            color: #176c74;
        }
        .muted {
            color: #566b72;
            font-size: 7.5px;
        }
        .empty {
            padding: 18px;
            text-align: center;
            color: #566b72;
            border: 1px dashed #cbd5e1;
        }
    </style>
</head>
<body>
    <div class="header">
        <table class="header-table">
            <tr>
                <td style="width: 34px; padding-right: 8px;">
                    <img src="{{ $brandLogoUri }}" alt="RuangRawat" width="28" height="28">
                </td>
                <td>
                    <p class="brand">RuangRawat — Rekapitulasi Laporan Kerusakan Fasilitas Kampus</p>
                    <p class="subtitle">Diekspor pada {{ $exportedAt }} WIB · Total {{ count($records) }} laporan sesuai filter aktif</p>
                </td>
            </tr>
        </table>
        @if ($filterSummary !== '')
            <p class="meta"><strong>Filter aktif:</strong> {{ $filterSummary }}</p>
        @endif
    </div>

    @if (count($records) === 0)
        <div class="empty">
            Tidak ada data laporan yang sesuai dengan filter yang dipilih.
        </div>
    @else
        <table>
            <thead>
                <tr>
                    <th style="width: 3%;">No</th>
                    <th style="width: 10%;">Tiket &amp; Tanggal</th>
                    <th style="width: 15%;">Fasilitas &amp; Lokasi</th>
                    <th style="width: 9%;">Kategori</th>
                    <th style="width: 10%;">Pelapor</th>
                    <th style="width: 10%;">Teknisi</th>
                    <th style="width: 9%;">Prioritas &amp; Status</th>
                    <th style="width: 11%;">SLA &amp; Kepatuhan</th>
                    <th style="width: 15%;">Catatan Penyelesaian</th>
                    <th style="width: 8%;">Rating</th>
                </tr>
            </thead>
            <tbody>
                @foreach ($records as $index => $row)
                    <tr>
                        <td>{{ $index + 1 }}</td>
                        <td>
                            <span class="code">{{ $row['code'] }}</span><br>
                            <span class="muted">{{ $row['created_at_label'] }}</span>
                        </td>
                        <td>
                            <strong>{{ $row['facility_name'] }}</strong><br>
                            <span class="muted">{{ $row['facility_asset_code'] }} · {{ $row['building_label'] }} · {{ $row['room_label'] }}</span><br>
                            <span class="muted">{{ $row['location_detail'] }}</span>
                        </td>
                        <td>{{ $row['category_name'] }}</td>
                        <td>{{ $row['reporter_name'] }}</td>
                        <td>{{ $row['technician_name'] }}</td>
                        <td>
                            <strong>{{ $row['priority_label'] }}</strong><br>
                            <span>{{ $row['status_label'] }}</span>
                        </td>
                        <td>
                            {{ $row['sla_due_label'] }}<br>
                            <span class="muted">{{ $row['sla_status_label'] }}</span>
                        </td>
                        <td>{{ $row['resolution_note'] }}</td>
                        <td>{{ $row['rating_label'] }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    @endif
</body>
</html>
