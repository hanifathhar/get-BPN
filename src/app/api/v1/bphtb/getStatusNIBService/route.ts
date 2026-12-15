import { NextResponse } from "next/server";
import { queryBphtbStatusByNib } from "@/lib/bphtb";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const nib = body.NIB ?? body.nib ?? "";

    const response = await queryBphtbStatusByNib(String(nib));
    return NextResponse.json(response, { status: 200 });
  } catch (error: any) {
    return NextResponse.json(
      {
        respon_code: "error",
        STATUS: "-",
        KETERANGAN: error.message || "Gagal memproses permintaan status NIB BPHTB",
      },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const nib = searchParams.get("NIB") ?? searchParams.get("nib") ?? "";

    const response = await queryBphtbStatusByNib(nib);
    return NextResponse.json(response, { status: 200 });
  } catch (error: any) {
    return NextResponse.json(
      {
        respon_code: "error",
        STATUS: "-",
        KETERANGAN: error.message || "Gagal memproses permintaan status NIB BPHTB",
      },
      { status: 500 }
    );
  }
}
