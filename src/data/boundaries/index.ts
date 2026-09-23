import boundary168 from './168.json';
import boundary171 from './171.json';
import boundary169 from './169.json';
import boundary170 from './170.json';
import boundary172 from './172.json';
import boundary173 from './173.json';
import boundary174 from './174.json';
import boundary175 from './175.json';
import boundary176 from './176.json';
import boundary148 from './148.json';
import boundary166 from './166.json';
import boundary164 from './164.json';
import boundary375 from './375.json';
import boundary9 from './9.json';

const boundaries: Record<number | string, any> = {
    164: boundary164,
    31: boundary164, // मोहान DB ID
    168: boundary168,
    22: boundary168, // मलिहाबाद DB ID
    171: boundary171,
    20: boundary171, // लखनऊ पश्चिम DB ID
    169: boundary169,
    23: boundary169, // बक्शी का तालाब DB ID
    170: boundary170,
    19: boundary170, // सरोजनी नगर DB ID
    172: boundary172,
    24: boundary172, // लखनऊ उत्तर DB ID
    173: boundary173,
    25: boundary173, // लखनऊ पूर्व DB ID
    174: boundary174,
    17: boundary174, // लखनऊ मध्य DB ID
    175: boundary175,
    16: boundary175, // लखनऊ कैंट DB ID
    176: boundary176,
    26: boundary176, // मोहनलालगंज DB ID
    148: boundary148,
    28: boundary148, // लहरपुर DB ID
    166: boundary166,
    21: boundary166, // भगवंतनगर DB ID
    375: boundary375,
    14: boundary375, // गाजीपुर सदर DB ID
    9: boundary9,
    18: boundary9, // सिकटा DB ID
};

export function getBoundaryGeoJson(numberOrId?: number | string) {
    if (!numberOrId) return null;
    return boundaries[numberOrId] || null;
}
