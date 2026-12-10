var normalize = require('@mapbox/geojson-normalize'),
    makizushi = require('@wikimedia/makizushi'),
    queue = require('queue-async'),
    path = require('path'),
    fs = require('fs'),
    sigmund = require('sigmund'),
    enforceDefaults = require('./lib/defaults.js'),
    normalizeStyle = require('./lib/normalizestyle.js'),
    cachepath = require('./lib/cachepath.js'),
    get = require('./lib/get.js');

var template = fs.readFileSync(__dirname + '/lib/template.xml', 'utf8');

module.exports = generateXML;

function generateXML(data, retina, callback) {
    var gj = normalize(data),
        q = queue(1);

    if (!gj) return callback(new Error('invalid GeoJSON'));

    for (var i = 0; i < gj.features.length; i++) {
        // Marker images are not loaded from URLs in the data: every point
        // gets a marker from the bundled icon set.
        if (gj.features[i] && gj.features[i].properties) {
            delete gj.features[i].properties['marker-url'];
        }
        gj.features[i] = enforceDefaults(normalizeStyle(gj.features[i]));
    }

    gj.features.filter(isPoint).forEach(function(feat) {
        q.defer(getMarker, feat, retina);
    });

    q.awaitAll(done);

    function done(err, ls) {
        if (err) return callback(err);
        // The JSON goes into a CDATA section, which "]]>" would end. ">" occurs
        // only inside JSON strings, where "\u003e" is the same value.
        var json = JSON.stringify(gj).replace(/>/g, '\\u003e');
        // A function replacer, so that "$'" or "$&" in the data is not expanded.
        return callback(null,
            template.replace('{{geojson}}', function() { return json; }));
    }
}

function getMarker(feature, retina, callback) {
    var fp = feature.properties || {},
        size = fp['marker-size'][0],
        symbol = fp['marker-symbol'] ? fp['marker-symbol'] : '',
        color = fp['marker-color'].replace('#', '');

    var options = {
        tint: color,
        base: 'pin',
        symbol: symbol,
        retina: retina,
        size: size
    };

    var path = cachepath(JSON.stringify(options)) + '.png';

    fs.exists(path, function(exists) {
        if (exists) {
            feature.properties['marker-path'] = path;
            return callback(null, path);
        } else {
            makizushi(options, rendered);
        }
    });

    function rendered(err, data) {
        if (err) return callback(err);
        fs.writeFile(path, data, written);
    }

    function written(err) {
        if (err) {
            return callback(err);
        } else {
            feature.properties['marker-path'] = path;
            callback(null, path);
        }
    }
}

function isPoint(feature) {
    return feature.geometry &&
        (feature.geometry.type === 'Point' ||
         feature.geometry.type === 'MultiPoint');
}

function setRequestClient(requestClient){
    get.requestClient = requestClient;
}

module.exports.setRequestClient = setRequestClient;
