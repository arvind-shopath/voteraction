const { getSurveyDetails } = require('./src/app/actions/survey');
async function test() {
    const res = await getSurveyDetails();
    console.log('Survey Details Result:', JSON.stringify(res, null, 2));
}
test().catch(console.error);
