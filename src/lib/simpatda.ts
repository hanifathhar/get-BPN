import mysql, { type Pool, type RowDataPacket } from "mysql2/promise";

let simpatdaPool: Pool | null = null;

function getSimpatdaPool(): Pool {
  if (simpatdaPool) {
    return simpatdaPool;
  }

  simpatdaPool = mysql.createPool({
    host: process.env.SIMPATDA_DB_HOST || "103.167.12.55",
    port: parseInt(process.env.SIMPATDA_DB_PORT || "3306", 10),
    user: process.env.SIMPATDA_DB_USER || "prg#s3rv3r#pro",
    password: process.env.SIMPATDA_DB_PASSWORD || "s3rv3r#2025%route.&",
    database: process.env.SIMPATDA_DB_NAME || "dbsimpatda",
    waitForConnections: true,
    connectionLimit: 10,
    connectTimeout: 10000,
  });

  return simpatdaPool;
}

export interface SimpatdaStsResponse {
  success?: string;
  message: string;
  data?: {
    no_sts: string;
  };
}

/**
 * Cek & verifikasi pembuatan STS SIMPATDA (tr_tetap JOIN skp_mineral) berdasarkan nosts_kab
 */
export async function querySimpatdaSts(nostsKab: string): Promise<SimpatdaStsResponse> {
  const cleanNostsKab = (nostsKab || "").trim();

  if (!cleanNostsKab) {
    return {
      message: "Gagal Membuat STS, Silahkan Periksa Lagi Inputan Anda",
    };
  }

  try {
    const pool = getSimpatdaPool();
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT a.* FROM tr_tetap a
       INNER JOIN skp_mineral b ON a.no_sts = b.no_sts
       WHERE a.verif = '0' AND b.no_sts_kab = ?
       LIMIT 1`,
      [cleanNostsKab]
    );

    if (rows.length === 0) {
      return {
        message: "Gagal Membuat STS, Silahkan Periksa Lagi Inputan Anda",
      };
    }

    const row = rows[0];
    const noSts = String(row.no_sts ?? "");

    if (String(row.verif) === "0") {
      return {
        success: "true",
        message: `Berhasil Membuat STS ${noSts}`,
        data: {
          no_sts: noSts,
        },
      };
    }

    return {
      message: "Maaf, STS ini sudah di bayar",
    };
  } catch (error: any) {
    console.error("Error executing querySimpatdaSts:", error);
    return {
      message: error.message || "Gagal terhubung ke Database MySQL SIMPATDA",
    };
  }
}
