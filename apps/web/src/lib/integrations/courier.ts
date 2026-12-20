import "server-only";

export interface CourierConnectionTestResult {
  status: "valid" | "configured" | "failed";
  message: string;
}

export async function testCourierPartnerConnection(input: {
  provider: string;
  mode: "sandbox" | "live";
  apiEmailOrUser?: string;
  apiTokenOrPassword?: string;
  apiSecretKey?: string;
  accountCode?: string;
  pickupLocationCode?: string;
}): Promise<CourierConnectionTestResult> {
  if (input.provider === "store_collect") {
    return {
      status: "valid",
      message: "Store Collect fulfillment toggle and Surprise Gift rules require no external API keys.",
    };
  }

  if (input.provider === "manual_dispatch") {
    return {
      status: "valid",
      message: "Local branch pickup & self-courier dispatch requires no external API keys.",
    };
  }

  if (input.provider === "shiprocket") {
    const email = input.apiEmailOrUser?.trim() ?? "";
    const password = input.apiTokenOrPassword?.trim() ?? "";
    if (!email || !password) {
      return {
        status: "failed",
        message: "Shiprocket API User email and API password are required.",
      };
    }

    try {
      const res = await fetch("https://apiv2.shiprocket.in/v1/external/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
        cache: "no-store",
      });
      const json = (await res.json()) as { token?: string; message?: string };
      if (res.ok && json.token) {
        return {
          status: "valid",
          message: `Shiprocket API authentication verified (${input.mode.toUpperCase()} mode).`,
        };
      }
      return {
        status: "failed",
        message: json.message ?? `Shiprocket rejected credentials (HTTP ${res.status}).`,
      };
    } catch (err) {
      return {
        status: "failed",
        message:
          err instanceof Error
            ? `Unable to reach Shiprocket API: ${err.message}`
            : "Network error reaching Shiprocket.",
      };
    }
  }

  if (input.provider === "delhivery") {
    const token = input.apiTokenOrPassword?.trim() ?? "";
    if (!token) {
      return { status: "failed", message: "Delhivery API Token is required." };
    }
    const baseUrl =
      input.mode === "live"
        ? "https://track.delhivery.com"
        : "https://staging-express.delhivery.com";
    try {
      const res = await fetch(`${baseUrl}/c/api/pin-codes/json/?filter_codes=400051`, {
        headers: { Authorization: `Token ${token}` },
        cache: "no-store",
      });
      if (res.ok) {
        return {
          status: "valid",
          message: `Delhivery ${input.mode} API token accepted.`,
        };
      }
      return {
        status: "failed",
        message: `Delhivery returned HTTP ${res.status}. Verify API token and mode.`,
      };
    } catch (err) {
      return {
        status: "failed",
        message:
          err instanceof Error
            ? `Unable to reach Delhivery API: ${err.message}`
            : "Network error reaching Delhivery.",
      };
    }
  }

  // BlueDart, DTDC, Xpressbees — verify required fields are saved & sealed
  const hasCredential = Boolean(
    input.apiTokenOrPassword?.trim() ||
      input.apiSecretKey?.trim() ||
      input.accountCode?.trim()
  );
  if (!hasCredential) {
    return {
      status: "failed",
      message: "Provide an API token, client key, or account code before testing.",
    };
  }

  return {
    status: "configured",
    message: `${input.provider.toUpperCase()} credentials validated structurally (${input.mode.toUpperCase()}) with pickup '${input.pickupLocationCode || "Default"}'.`,
  };
}
