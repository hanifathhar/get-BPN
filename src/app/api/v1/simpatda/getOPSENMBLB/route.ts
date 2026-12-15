import { NextResponse } from "next/server";
import { querySimpatdaSts } from "@/lib/simpatda";

const SIMPATDA_API_KEY = process.env.SIMPATDA_API_KEY || "tapsel123";
const SIMPATDA_BASIC_TOKEN =
  process.env.SIMPATDA_BASIC_TOKEN || "Basic YXBpLXBhZGw6JGltNGx1bmd1TlBAREw=";

async function parseRequestBody(request: Request): Promise<Record<string, any>> {
  const contentType = (request.headers.get("content-type") || "").toLowerCase();

  if (
    contentType.includes("multipart/form-data") ||
    contentType.includes("application/x-www-form-urlencoded")
  ) {
    const formData = await request.formData().catch(() => null);
    if (formData) {
      const obj: Record<string, any> = {};
      formData.forEach((value, key) => {
        obj[key] = typeof value === "string" ? value : value.name;
      });
      return obj;
    }
  }

  const rawText = await request.text().catch(() => "");
  if (!rawText) return {};

  try {
    return JSON.parse(rawText);
  } catch {
    const params = new URLSearchParams(rawText);
    const obj: Record<string, any> = {};
    params.forEach((value, key) => {
      obj[key] = value;
    });
    return obj;
  }
}

export async function POST(request: Request) {
  try {
    const apiKey = request.headers.get("x-api-key") || "";
    const authHeader = request.headers.get("authorization") || "";

    if (apiKey !== SIMPATDA_API_KEY || authHeader !== SIMPATDA_BASIC_TOKEN) {
      return NextResponse.json(
        {
          message: "Akses API di Tolak",
        },
        { status: 401 }
      );
    }

    const body = await parseRequestBody(request);
    const nostsKab = body.nosts_kab ?? "";

    const response = await querySimpatdaSts(String(nostsKab));
    return NextResponse.json(response, { status: 200 });
  } catch (error: any) {
    return NextResponse.json(
      {
        message: error.message || "Gagal memproses permintaan STS SIMPATDA",
      },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  try {
    const apiKey = request.headers.get("x-api-key") || "";
    const authHeader = request.headers.get("authorization") || "";

    if (apiKey !== SIMPATDA_API_KEY || authHeader !== SIMPATDA_BASIC_TOKEN) {
      return NextResponse.json(
        {
          message: "Akses API di Tolak",
        },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const nostsKab = searchParams.get("nosts_kab") ?? "";

    const response = await querySimpatdaSts(String(nostsKab));
    return NextResponse.json(response, { status: 200 });
  } catch (error: any) {
    return NextResponse.json(
      {
        message: error.message || "Gagal memproses permintaan STS SIMPATDA",
      },
      { status: 500 }
    );
  }
}
