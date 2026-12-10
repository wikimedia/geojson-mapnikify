var test = require('tape'),
    fs = require('fs'),
    generatexml = require('../');

var template = fs.readFileSync(__dirname + '/../lib/template.xml', 'utf8').split('{{geojson}}');

function line(properties) {
    return {
        type: 'Feature',
        geometry: { type: 'LineString', coordinates: [[0, 0], [1, 1]] },
        properties: properties
    };
}

test('property values stay inside the inline CDATA section', function(t) {
    var values = [
        ']]></Parameter></Datasource></Layer><Layer name="x"></Layer><![CDATA[',
        "$'<Layer name=\"x\"/>",
        '$&$`$$',
        'a <b> & c'
    ];
    t.plan(values.length * 4);
    values.forEach(function(value) {
        generatexml(line({ title: value }), false, function(err, xml) {
            t.equal(err, null, 'no error for ' + value);
            var json = xml.slice(template[0].length, xml.length - template[1].length);
            t.equal(template[0] + json + template[1], xml, 'template kept for ' + value);
            t.equal(json.indexOf(']]>'), -1, 'CDATA not closed early for ' + value);
            t.equal(JSON.parse(json).features[0].properties.title, value, 'value round-trips for ' + value);
        });
    });
});
