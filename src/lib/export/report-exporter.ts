"use client";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import type { LaporanResult } from "@/lib/services/laporan.service";
import { ATTENDANCE_LABELS, ROLE_LABELS, SCHOOL_INFO } from "@/lib/constants";
import { formatDateID, formatTimeShort } from "@/lib/utils";

/**
 * Ekspor Laporan Rekapitulasi ke PDF resmi SMA Terbuka Smart Sukses School
 */
export function exportLaporanToPDF(report: LaporanResult) {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });

  // Kop Surat Header
  doc.setFillColor(11, 42, 107); // #0b2a6b
  doc.rect(0, 0, 297, 26, "F");
  doc.setFillColor(124, 181, 24); // #7cb518
  doc.rect(0, 26, 297, 2, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text(SCHOOL_INFO.name.toUpperCase(), 14, 12);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(
    `Laporan Rekapitulasi Kehadiran & Kedisiplinan Guru/Staff — ${report.label_periode}`,
    14,
    19
  );

  // Meta Ringkasan
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(9);
  const generatedAt = new Date().toLocaleString("id-ID", {
    timeZone: SCHOOL_INFO.timezone,
  });
  doc.text(
    `Rentang Tanggal: ${report.start_date} s/d ${report.end_date}   |   Rata-rata Kehadiran: ${report.ringkasan.rata_kehadiran}%   |   Rata-rata Kedisiplinan: ${report.ringkasan.rata_kedisiplinan}%   |   Dicetak: ${generatedAt} WIB`,
    14,
    35
  );

  // Tabel Rekap Pegawai
  autoTable(doc, {
    startY: 40,
    head: [
      [
        "No",
        "Nama Pegawai",
        "NIP / NUPTK",
        "Peran",
        "Mapel / Divisi",
        "Hadir",
        "Terlambat",
        "Izin",
        "Sakit",
        "Alpa",
        "Jurnal",
        "Kehadiran",
        "Kedisiplinan",
      ],
    ],
    body: report.rekap_pegawai.map((r, idx) => [
      String(idx + 1),
      r.guru.nama_lengkap,
      r.guru.nip_nuptk,
      ROLE_LABELS[r.guru.role],
      r.guru.mata_pelajaran || r.guru.jabatan || "-",
      String(r.hadir),
      String(r.terlambat),
      String(r.izin),
      String(r.sakit),
      String(r.alpha),
      String(r.total_jurnal),
      `${r.persentase_kehadiran}%`,
      `${r.persentase_kedisiplinan}%`,
    ]),
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    headStyles: {
      fillColor: [11, 42, 107],
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },
    alternateRowStyles: { fillColor: [241, 245, 249] },
    columnStyles: {
      0: { halign: "center", cellWidth: 10 },
      5: { halign: "center" },
      6: { halign: "center" },
      7: { halign: "center" },
      8: { halign: "center" },
      9: { halign: "center" },
      10: { halign: "center" },
      11: { halign: "center", fontStyle: "bold" },
      12: { halign: "center", fontStyle: "bold" },
    },
  });

  // Footer catatan
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Smart Sukses School — Dokumen Resmi Sistem Informasi Absensi | Halaman ${i} dari ${pageCount}`,
      14,
      202
    );
  }

  const filename = `Laporan-Absensi-${report.periode}-${report.start_date}.pdf`;
  doc.save(filename);
}

/**
 * Ekspor Laporan Rekapitulasi ke Excel (.xlsx) multi-sheet (Rekap + Presensi + Jurnal)
 */
export function exportLaporanToExcel(report: LaporanResult) {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Rekapitulasi per Pegawai
  const rekapSheetData = report.rekap_pegawai.map((r, idx) => ({
    No: idx + 1,
    "Nama Pegawai": r.guru.nama_lengkap,
    "NIP / NUPTK": r.guru.nip_nuptk,
    Peran: ROLE_LABELS[r.guru.role],
    "Mapel / Divisi": r.guru.mata_pelajaran || r.guru.jabatan || "-",
    "Hadir Tepat Waktu": r.hadir,
    Terlambat: r.terlambat,
    Izin: r.izin,
    Sakit: r.sakit,
    Alpa: r.alpha,
    "Total Hari Tercatat": r.total_hari,
    "Jumlah Jurnal": r.total_jurnal,
    "Kehadiran (%)": r.persentase_kehadiran,
    "Kedisiplinan (%)": r.persentase_kedisiplinan,
  }));
  const wsRekap = XLSX.utils.json_to_sheet(rekapSheetData);
  XLSX.utils.book_append_sheet(wb, wsRekap, "Rekap Kehadiran");

  // Sheet 2: Detail Presensi
  const presensiSheetData = report.detail_presensi.map((p, idx) => ({
    No: idx + 1,
    Tanggal: p.tanggal,
    "Hari & Tanggal": formatDateID(p.tanggal),
    "Nama Pegawai": p.guru?.nama_lengkap || "-",
    "NIP / NUPTK": p.guru?.nip_nuptk || "-",
    Status: ATTENDANCE_LABELS[p.status_kehadiran],
    "Jam Masuk": formatTimeShort(p.waktu_masuk),
    "Jam Pulang": formatTimeShort(p.waktu_pulang),
    Dikoreksi: p.is_corrected ? "Ya" : "Tidak",
    Keterangan: p.keterangan || "-",
  }));
  const wsPresensi = XLSX.utils.json_to_sheet(presensiSheetData);
  XLSX.utils.book_append_sheet(wb, wsPresensi, "Detail Presensi");

  // Sheet 3: Jurnal Mengajar & Aktivitas
  const jurnalSheetData = report.detail_jurnal.map((j, idx) => ({
    No: idx + 1,
    Tanggal: j.tanggal,
    "Nama Pegawai": j.guru?.nama_lengkap || "-",
    "Kelas / Unit": j.kelas,
    "Mapel / Divisi": j.mata_pelajaran,
    "Materi / Aktivitas": j.materi_pembelajaran,
    Catatan: j.catatan_kelas || "-",
  }));
  const wsJurnal = XLSX.utils.json_to_sheet(jurnalSheetData);
  XLSX.utils.book_append_sheet(wb, wsJurnal, "Jurnal Mengajar");

  const filename = `Laporan-Absensi-${report.periode}-${report.start_date}.xlsx`;
  XLSX.writeFile(wb, filename);
}
