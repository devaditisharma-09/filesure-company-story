const tests = [];

export function test(name, callback) {
    tests.push({ name, callback });
}

export function assertEqual(actual, expected, message = "") {
    if (!Object.is(actual, expected)) {
        throw new Error(
            `${message} Expected: ${expected}, Actual: ${actual}`
        );
    }
}

export async function runTests() {
    const result = document.getElementById("result");

    let passed = 0;
    let failed = 0;

    const output = [];

    for (const { name, callback } of tests) {
        try {
            await callback();

            passed++;
            output.push(`PASS - ${name}`);
        } catch (error) {
            failed++;
            output.push(`FAIL - ${name}`);
            output.push(`       ${error.message}`);

            console.error(name, error);
        }
    }

    output.push("");
    output.push("------------------------------");
    output.push(`Total Tests: ${tests.length}`);
    output.push(`Passed: ${passed}`);
    output.push(`Failed: ${failed}`);

    result.textContent = output.join("\n");
}