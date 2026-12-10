var test = require('tape'),
    generatexml = require('../');

function point(properties) {
    return {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [0, 0] },
        properties: properties
    };
}

// Nothing listens on port 1 of the loopback address, so a request to it fails at once.
var urls = [
    'http://127.0.0.1:1/marker.png',
    '127.0.0.1:1/marker.png',
    12345,
    { a: 1 }
];

// JSON.parse() makes "__proto__" an own property. Copying the properties
// then sets it as their prototype.
var inherited = JSON.parse('{"__proto__":{"marker-url":"http://127.0.0.1:1/marker.png"}}');

test('marker-url is ignored and the point gets a bundled marker', function(t) {
    var cases = urls.map(function(url) {
        return { 'marker-url': url, 'marker-color': '#f00' };
    }).concat([inherited]);
    t.plan(cases.length * 3);
    cases.forEach(function(properties) {
        generatexml(point(properties), false, function(err, xml) {
            t.error(err, 'no error for ' + JSON.stringify(properties));
            t.equal(xml.indexOf('marker-url'), -1, 'marker-url is not in the output');
            t.ok(/"marker-path":"[^"]+\.png"/.test(xml), 'the point has a marker image');
        });
    });
});
