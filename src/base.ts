import type { checkData, TRData, validRating } from "./zod";

export const ratings: string[] = [
    "i dont know",
    "favorite",
    "want to do",
    "could be convinced",
    "not interested",
    "hard limit",
];

export function formatRating(rating: validRating) {
    return Number.isInteger(rating) ? ratings[rating]
        : `${ratings[Math.floor(rating)]} / ${ratings[Math.ceil(rating)]}`;
}

/** The runtime / template-specific representation of a check */
export type kinkcheck = { ratings: validRating[][][] };

type RatingWeight = (rating: validRating, other: validRating) => number;

export const matchingWeights = {
    flat: {
        name: "Flat",
        description: "Both ratings have equal weight. (actual average)",
        weight: () => 1,
    },
    nicole: {
        name: "Nicole's",
        description: '"Favorite" counts 2× when the other person at least "could be convinced". Otherwise it counts 1×. "Want to do" and "could be convinced" count 1×. "Not interested" counts 2×, and halfway to "hard limit" counts 2.5×. The other half-steps are interpolated linearly.',
        weight: (rating: validRating, other: validRating) =>
            rating < 2 && other > 3 ? 1 : Math.max(1, 3 - rating, rating - 2),
    },
};
export type MatchingWeights = keyof typeof matchingWeights;

function matchRating(a: validRating, b: validRating, weight: RatingWeight): validRating {
    if (!a || !b) return a || b;
    if (a == 5 || b == 5) return 5;
    const weightA = weight(a, b), weightB = weight(b, a);
    const average = (a * weightA + b * weightB) / (weightA + weightB);
    return (Math.round(average * 2) / 2) as validRating;
}

export function match(
    { ratings: a }: kinkcheck,
    { ratings: b }: kinkcheck,
    weight: RatingWeight = matchingWeights.flat.weight,
): kinkcheck {
    return {
        ratings: a.map((rA, cat) =>
            rA.map((rsA, kink) =>
                rsA.map((ratA, pos) => matchRating(ratA, b[cat][kink][pos], weight)),
            ),
        ),
    };
}

export function updateCheck(oldCheck: checkData, newCheck: checkData): checkData {
    const ratings = Array(Math.max(oldCheck.ratings.length, newCheck.ratings.length));
    for (let i = 0; i < ratings.length; i++) {
        const a = oldCheck.ratings[i], b = newCheck.ratings[i];
        ratings[i] = typeof b === "number" || (b && b.length) ? b : a;
    }
    return { ratings };
}

export function encodeRow(data: checkData, ids: number[], values: validRating[]) {
    if (ids.length === 1) {
        data.ratings[ids[0]] = new Set(values).size === 1 ? values[0] : values;
    } else {
        ids.forEach((id, p) => data.ratings[id] = values[p]);
    }
}

export function decodeRow(data: checkData, ids: number[], count: number): validRating[] {
    return Array.from({ length: count }, (_, p) => {
        const value = data.ratings[ids.length === 1 ? ids[0] : ids[p]];
        if (typeof value === "number") return value;
        if (!value) return 0;
        if (new Set(value).size === 1) return value[0];
        return ids.length === 1 && value.length === count ? value[p] : 0;
    });
}

export function encodeKinkCheck({ kinks }: TRData, { ratings }: kinkcheck): checkData {
    const data: checkData = { ratings: [] };
    kinks.forEach(([, rows], cat) => rows.forEach(([, , ids], i) =>
        encodeRow(data, ids, ratings[cat][i])));
    return data;
}

export function decodeKinkCheck({ kinks }: TRData, data: checkData): kinkcheck {
    const ratings = kinks.map(([, rows]) =>
        rows.map(([, positions, ids]) => decodeRow(data, ids, positions.length)));
    return { ratings };
}
