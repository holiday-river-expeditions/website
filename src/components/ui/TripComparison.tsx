import Link from 'next/link';
import { rapidClassLabel } from '@/components/ui/TripFacts';

/** The trip fields the table reads, as riverBySlugQuery projects them. */
export interface ComparableTrip {
    _id: string;
    name?: string | null;
    slug?: { current?: string | null } | null;
    tripType?: { name?: string | null } | null;
    startingPrice?: string | null;
    durationLabel?: string | null;
    duration?: number | null;
    maxRapidClass?: number | null;
    minAge?: number | null;
    meetingPlace?: string | null;
    season?: string | null;
}

/**
 * The trips on a section worth setting side by side: two or more of the
 * same type, shortest first. The Upper, Lower and Full San Juan trips are
 * the case this was built for (HRE-7). A river trip and the combo that
 * shares its stretch are different kinds of trip, so Westwater and
 * Cataract get no table. With several types on one section, the type with
 * the most trips wins.
 */
export function comparableTrips<T extends ComparableTrip>(
    trips: readonly T[],
): T[] {
    const byType = new Map<string, T[]>();
    for (const trip of trips) {
        const type = trip.tripType?.name;
        if (!type || !trip.name || !trip.slug?.current) continue;
        byType.set(type, [...(byType.get(type) ?? []), trip]);
    }
    const largest = [...byType.values()].sort((a, b) => b.length - a.length)[0];
    if (!largest || largest.length < 2) return [];
    return [...largest].sort(
        (a, b) =>
            (a.duration ?? Infinity) - (b.duration ?? Infinity) ||
            (a.name ?? '').localeCompare(b.name ?? ''),
    );
}

interface ComparisonRow {
    label: string;
    values: (string | null)[];
}

/** One row per fact that at least one of the trips has. */
export function comparisonRows(
    trips: readonly ComparableTrip[],
): ComparisonRow[] {
    const rows: ComparisonRow[] = [
        { label: 'Length', values: trips.map((t) => t.durationLabel ?? null) },
        {
            label: 'Starts at',
            values: trips.map((t) => t.startingPrice ?? null),
        },
        {
            label: 'Whitewater',
            values: trips.map((t) => rapidClassLabel(t.maxRapidClass)),
        },
        {
            label: 'Min Age',
            values: trips.map((t) => (t.minAge ? String(t.minAge) : null)),
        },
        { label: 'Meet at', values: trips.map((t) => t.meetingPlace ?? null) },
        { label: 'Season', values: trips.map((t) => t.season ?? null) },
    ];
    return rows.filter((row) => row.values.some(Boolean));
}

/**
 * Side by side facts for the trips on one section. A real table, so a
 * screen reader announces the trip and the fact for each cell. It scrolls
 * sideways on a phone instead of squeezing three trips into the screen.
 */
export function TripComparison({
    trips,
}: {
    trips: readonly ComparableTrip[];
}) {
    const rows = comparisonRows(trips);
    if (trips.length < 2 || rows.length === 0) return null;

    const labelClass =
        'font-alt-gothic text-[12px] font-medium uppercase leading-[1.3] tracking-[0.05em] text-onyx/70';

    return (
        <div
            // Focusable so a keyboard user can scroll it (axe:
            // scrollable-region-focusable).
            tabIndex={0}
            role='region'
            aria-label='Trip comparison'
            className='overflow-x-auto outline-none focus-visible:ring-2 focus-visible:ring-holiday-red focus-visible:ring-offset-4'
        >
            <table className='w-full min-w-[36rem] border-collapse text-left'>
                <thead>
                    <tr className='border-b-2 border-holiday-red'>
                        <td />
                        {trips.map((trip) => (
                            <th
                                key={trip._id}
                                scope='col'
                                className='px-4 pb-3 align-bottom font-alt-gothic text-h3 font-semibold uppercase leading-h3 text-holiday-red'
                            >
                                <Link
                                    href={`/trips/${trip.slug?.current}`}
                                    className='transition-opacity hover:opacity-70'
                                >
                                    {trip.name}
                                </Link>
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row) => (
                        <tr
                            key={row.label}
                            className='border-b border-holiday-grey/40'
                        >
                            <th
                                scope='row'
                                className={`py-3 pr-4 ${labelClass}`}
                            >
                                {row.label}
                            </th>
                            {row.values.map((value, i) => (
                                <td
                                    key={trips[i]._id}
                                    className='px-4 py-3 text-body leading-body text-onyx'
                                >
                                    {value ?? (
                                        <span aria-label='Not listed'>-</span>
                                    )}
                                </td>
                            ))}
                        </tr>
                    ))}
                    <tr>
                        <td />
                        {trips.map((trip) => (
                            <td key={trip._id} className='px-4 py-4'>
                                <Link
                                    href={`/trips/${trip.slug?.current}`}
                                    className='font-bold text-holiday-red underline'
                                >
                                    Dates and details
                                    <span className='sr-only'>
                                        {' '}
                                        for {trip.name}
                                    </span>
                                </Link>
                            </td>
                        ))}
                    </tr>
                </tbody>
            </table>
        </div>
    );
}
