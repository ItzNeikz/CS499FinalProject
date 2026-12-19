// One-off migration for an existing database:
//  1. converts string prices ("799.00") to numbers
//  2. reports duplicate trip codes (which block the unique index)
//  3. rebuilds the trips indexes to match the schema (replaces the old non-unique code index)
// Run with: npm run db:migrate
const Mongoose = require('./db');
const Trip = require('./travlr');

const migrate = async () => {
    const converted = await Trip.collection.updateMany(
        { perPerson: { $type: 'string' } },
        [{ $set: { perPerson: { $convert: { input: '$perPerson', to: 'double', onError: '$perPerson' } } } }]
    );
    console.log(`Converted prices on ${converted.modifiedCount} trip(s)`);

    const unconverted = await Trip.collection
        .find({ perPerson: { $type: 'string' } }, { projection: { code: 1, perPerson: 1 } })
        .toArray();
    unconverted.forEach(t => console.log(`Non-numeric price left unchanged: ${t.code} = "${t.perPerson}"`));

    const duplicates = await Trip.collection.aggregate([
        { $group: { _id: '$code', count: { $sum: 1 } } },
        { $match: { count: { $gt: 1 } } }
    ]).toArray();
    if (duplicates.length) {
        duplicates.forEach(d => console.log(`Duplicate code: ${d._id} (${d.count} trips)`));
        throw new Error('Resolve duplicate trip codes before building the unique index');
    }

    const dropped = await Trip.syncIndexes();
    console.log('Dropped stale indexes:', dropped);
    console.log('Current indexes:', (await Trip.collection.indexes()).map(i => i.name));
};

migrate()
    .catch(err => {
        console.error(err.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        await Mongoose.connection.close();
    });
