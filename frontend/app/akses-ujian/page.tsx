// [UI] KOMPONEN · AKSES UJIAN SISWA (/akses-ujian) — halaman input kode akses ujian
import { redirect } from "next/navigation";

export default function MasukUjianPage() {
  redirect("/login?sebagai=siswa");
}
