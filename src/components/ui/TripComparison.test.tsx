import { describe, expect, test } from 'vitest';
import {
    type ComparableTrip,
    comparableTrips,
    comparisonRows,
} from './TripComparison';

const trip = (
    name: string,
    type: string,
    more: Partial<ComparableTrip> = {},
): ComparableTrip => ({
    _id: name,
    name,
    slug: { current: name.toLowerCase().replace(/\s+/g, '-') },
    tripType: { name: type },
    ...more,
});

describe('comparableTrips', () => {
    test('lists trips of one type shortest first', () => {
        const trips = comparableTrips([
            trip('Full', 'Rafting', { duration: 5 }),
            trip('Lower', 'Rafting', { duration: 4 }),
            trip('Upper', 'Rafting', { duration: 3 }),
        ]);
        expect(trips.map((t) => t.name)).toEqual(['Upper', 'Lower', 'Full']);
    });

    test('a river trip and a combo on the same stretch are not compared', () => {
        expect(
            comparableTrips([
                trip('Westwater Canyon', 'Rafting'),
                trip('Moab Biking & Westwater Canyon', 'Combo'),
            ]),
        ).toEqual([]);
    });

    test('a single trip has nothing to compare with', () => {
        expect(comparableTrips([trip('Yampa River', 'Rafting')])).toEqual([]);
    });

    test('leaves out a trip with no page to link to', () => {
        const trips = comparableTrips([
            trip('Upper', 'Rafting'),
            trip('Lower', 'Rafting'),
            { ...trip('Draft', 'Rafting'), slug: null },
        ]);
        expect(trips.map((t) => t.name)).toEqual(['Lower', 'Upper']);
    });
});

describe('comparisonRows', () => {
    test('keeps a fact any trip has and drops one none has', () => {
        const rows = comparisonRows([
            trip('Upper', 'Rafting', {
                durationLabel: '3 Days',
                maxRapidClass: 2,
                meetingPlace: 'Bluff, UT',
            }),
            trip('Lower', 'Rafting', {
                durationLabel: '4 Days',
                meetingPlace: 'Blanding, UT',
                minAge: 0,
            }),
        ]);
        expect(rows).toEqual([
            { label: 'Length', values: ['3 Days', '4 Days'] },
            { label: 'Whitewater', values: ['Class II', null] },
            { label: 'Meet at', values: ['Bluff, UT', 'Blanding, UT'] },
        ]);
    });
});
