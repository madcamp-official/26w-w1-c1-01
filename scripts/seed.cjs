'use strict';

// Generate Spring's data.sql from the same catalog used by the static preview.
// Resolve foreign keys by slug and filter order so existing IDs and edits survive restarts.
const {writeFileSync} = require('node:fs');
const {catalogPages, termGroups} = require('../data/terms.js');
const sql = ['SET AUTOCOMMIT = 0;'];
const literal = value => value == null ? 'NULL' : "'" + value.replaceAll('\\','\\\\').replaceAll("'","''") + "'";
const categoryId = page => '(SELECT id FROM categories WHERE slug = ' + literal(page) + ')';

Object.entries(catalogPages).forEach(([page,[name,description,groups]], order) => {
  sql.push(`INSERT INTO categories (slug,name,description,sort_order)
    SELECT ${literal(page)},${literal(name)},${literal(description)},${order}
    FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug=${literal(page)});`);
  groups.forEach((group,index) => {
    sql.push(`INSERT INTO term_groups (category_id,name,sort_order)
      SELECT ${categoryId(page)},${literal(group)},${index}
      FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM term_groups WHERE category_id=${categoryId(page)} AND sort_order=${index});`);
  });
});

const seen = new Set();
for (const {page,visual,items} of termGroups) {
  for (const t of items) {
    if (seen.has(t.id) || !catalogPages[page][2][t.group]) throw Error('Invalid catalog entry: '+t.id);
    const fields = [t.ko,t.en,t.desc,t.extra,t.cue,t.request].map(literal).join(',');
    sql.push(`INSERT INTO terms (slug,term_group_id,korean_name,english_name,description,extra_keywords,search_cues,ai_request,is_visual_example,sort_order)
      SELECT ${literal(t.id)},g.id,${fields},${!!visual},${seen.size}
      FROM term_groups g WHERE g.category_id=${categoryId(page)} AND g.sort_order=${t.group}
      AND NOT EXISTS (SELECT 1 FROM terms WHERE slug=${literal(t.id)});`);
    seen.add(t.id);
  }
}
sql.push('COMMIT;', 'SET AUTOCOMMIT = 1;');
writeFileSync(process.argv[2],sql.join('\n')+'\n');
