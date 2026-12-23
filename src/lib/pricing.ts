import type { AccessPlanDTO } from "@/lib/types";

/**
 * Pure helper converting a dynamic AccessPlan duration to approximate days (`null` = Lifetime).
 */
export function computePlanDurationDays(plan: Pick<AccessPlanDTO, "durationValue" | "durationUnit" | "durationDays">): number | null {
    if (plan.durationUnit === "lifetime" || plan.durationValue === null) {
        return null;
    }
    const val = Number(plan.durationValue);
    if (!Number.isFinite(val) || val <= 0) {
        return plan.durationDays ?? null;
    }
    switch (plan.durationUnit) {
        case "days":
            return Math.round(val);
        case "months":
            return Math.round(val * 30);
        case "years":
            return Math.round(val * 365);
        default:
            return plan.durationDays ?? null;
    }
}

export function formatPlanDuration(plan: Pick<AccessPlanDTO, "durationValue" | "durationUnit" | "durationDays">): string {
    if (plan.durationUnit === "lifetime" || plan.durationValue === null) {
        return "Lifetime Access";
    }
    const val = Number(plan.durationValue);
    if (!Number.isFinite(val) || val <= 0) {
        if (plan.durationDays && plan.durationDays > 0) {
            return `${plan.durationDays} days`;
        }
        return "Lifetime Access";
    }
    const singular = plan.durationUnit.replace(/s$/, "");
    return `${val} ${val === 1 ? singular : plan.durationUnit}`;
}

export function formatEndsIn(expiresAtIso: string, nowMs: number): string {
    const diffMs = new Date(expiresAtIso).getTime() - nowMs;
    if (!Number.isFinite(diffMs) || diffMs <= 0) return "";
    const hours = Math.floor(diffMs / 3600000);
    if (hours < 24) {
        return hours <= 1 ? "Ends in <1h" : `Ends in ${hours}h`;
    }
    const days = Math.ceil(diffMs / 86400000);
    return days === 1 ? "Ends in 1 day" : `Ends in ${days} days`;
}

/**
 * Authoritative price resolver used on BOTH server (checkout/order/request creation)
 * and client UI (strikethrough + promo tag + live countdown).
 */
export function getEffectivePlanPrice(
    plan: AccessPlanDTO,
    nowMs: number = Date.now()
): {
    priceINR: number;
    regularPriceINR: number;
    isOfferActive: boolean;
    isOfferExpired: boolean;
    offerLabel: string;
    endsInLabel: string;
} {
    const regularPriceINR = Math.max(0, Number(plan.priceINR) || 0);
    const hasSpecial =
        plan.specialPriceINR !== null &&
        plan.specialPriceINR !== undefined &&
        Number.isFinite(Number(plan.specialPriceINR)) &&
        Number(plan.specialPriceINR) >= 0 &&
        Number(plan.specialPriceINR) < regularPriceINR;

    if (!hasSpecial) {
        return {
            priceINR: regularPriceINR,
            regularPriceINR,
            isOfferActive: false,
            isOfferExpired: false,
            offerLabel: "",
            endsInLabel: "",
        };
    }

    const expMs = plan.specialPriceExpiresAt
        ? new Date(plan.specialPriceExpiresAt).getTime()
        : null;
    const isExpired = expMs !== null && Number.isFinite(expMs) && expMs <= nowMs;

    if (isExpired) {
        return {
            priceINR: regularPriceINR,
            regularPriceINR,
            isOfferActive: false,
            isOfferExpired: true,
            offerLabel: "",
            endsInLabel: "",
        };
    }

    return {
        priceINR: Number(plan.specialPriceINR),
        regularPriceINR,
        isOfferActive: true,
        isOfferExpired: false,
        offerLabel: plan.specialPriceLabel?.trim() || "Special Offer",
        endsInLabel: plan.specialPriceExpiresAt
            ? formatEndsIn(plan.specialPriceExpiresAt, nowMs)
            : "",
    };
}
