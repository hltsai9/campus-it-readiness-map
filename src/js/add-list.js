// What can be put on the map, by group: the tools on the left in Edit map. Each icon is one SVG path (24 x 24).
var ADD_LIST = [
  { key: "bld", label: "Buildings", icon: "M4 21V7l8-4 8 4v14M9 21v-5h6v5M9 10h.01M15 10h.01M9 13h.01M15 13h.01", items: [
    { kind: "building", label: "Building", icon: "M4 21V7l8-4 8 4v14M9 21v-5h6v5M9 10h.01M15 10h.01M9 13h.01M15 13h.01" },
    { kind: "bridge", label: "Sky bridge", icon: "M3 20V9h5v11M16 20V9h5v11M8 12h8M8 15h8" } ] },
  { key: "road", label: "Roads", icon: "M6 21L9 3M18 21L15 3M12 5v2M12 11v2M12 17v2", items: [
    { kind: "road", label: "Road", icon: "M6 21L9 3M18 21L15 3M12 5v2M12 11v2M12 17v2" },
    { kind: "curve", label: "Curved road", icon: "M3 21C3 11 11 3 21 3M9 21C9 14 14 9 21 9" },
    { kind: "roundabout", label: "Roundabout", icon: "M7 12a5 5 0 1 0 10 0a5 5 0 1 0 -10 0zM12 2v5M12 17v5M2 12h5M17 12h5" },
    { kind: "median", label: "Road median", icon: "M3 4h18M3 20h18M3 10h18v4H3z" },
    { kind: "walk", label: "Walkway", icon: "M8 21L10 3M16 21L14 3M9.4 8h5.2M8.8 13h6.4M8.2 18h7.6" } ] },
  { key: "lot", label: "Parking", icon: "M3 4h18v16H3zM7 4v5M11 4v5M15 4v5M7 15v5M11 15v5M15 15v5", items: [
    { kind: "lot", label: "Parking lot", icon: "M3 4h18v16H3zM7 4v5M11 4v5M15 4v5M7 15v5M11 15v5M15 15v5" },
    { kind: "solar", label: "Solar parking", icon: "M4 9l2-5h12l2 5zM9 4l-1 5M15 4l1 5M5 6.5h14M8 9v10M16 9v10M3 19h18" } ] },
  { key: "plant", label: "Plants", icon: "M12 22v-5M12 3l6 9h-3l4 5H5l4-5H6z", items: [
    { kind: "tree", label: "Tree", icon: "M12 22v-5M12 3l6 9h-3l4 5H5l4-5H6z" },
    { kind: "paloverde", label: "Palo verde", icon: "M12 21v-6M12 15l-4-4M12 15l4-5M3 9c2-3 5-4 9-4s7 1 9 4c-3 2-15 2-18 0z" },
    { kind: "mesquite", label: "Mesquite", icon: "M11 21c1-3-1-4 0-7M11 14l-4-3M11 14l5-3M2 9q10-7 20 0q-10 3-20 0z" },
    { kind: "ironwood", label: "Ironwood", icon: "M12 21v-6M5 11a7 6 0 1 1 14 0a7 5 0 0 1-14 0z" },
    { kind: "dwillow", label: "Desert willow", icon: "M12 21V3M12 8c-3 0-6 2-7 6M12 8c3 0 6 2 7 6M12 12c-2 0-4 2-4 4M12 12c2 0 4 2 4 4" },
    { kind: "palm", label: "Palm tree", icon: "M12 22c0-5 .5-9 0-12M12 10C9 6 5 6 3 10M12 10c3-4 7-4 9 0M12 10c-1-4-4-6-7-6M12 10c1-4 4-6 7-6" },
    { kind: "saguaro", label: "Saguaro", icon: "M10 21V5a2 2 0 0 1 4 0v16M10 14H7a1.5 1.5 0 0 1-1.5-1.5V9M14 11h3a1.5 1.5 0 0 0 1.5-1.5V7" },
    { kind: "barrel", label: "Golden barrel", icon: "M4 13a8 7 0 1 0 16 0a8 7 0 1 0 -16 0zM12 6v14M8 7q-2 6 0 12M16 7q2 6 0 12" },
    { kind: "pear", label: "Prickly pear", icon: "M7 16a4 5 0 1 0 8 0a4 5 0 1 0-8 0zM14 8a3 4 0 1 0 6 0a3 4 0 1 0-6 0zM4 8a2.5 3.5 0 1 0 5 0a2.5 3.5 0 1 0-5 0z" },
    { kind: "cholla", label: "Cholla", icon: "M12 21v-7M12 14l-4-4V6M12 14l4-5V5M12 14V9" },
    { kind: "agave", label: "Agave", icon: "M12 21L4 9l8 9 8-9zM12 21L9 3l3 15 3-15z" },
    { kind: "ocotillo", label: "Ocotillo", icon: "M12 21L5 4M12 21L9 3M12 21V2M12 21l3-19M12 21l7-17" },
    { kind: "spoon", label: "Desert spoon", icon: "M12 20L4 6M12 20L2 12M12 20L8 4M12 20V3M12 20l4-16M12 20l8-14M12 20l10-8" },
    { kind: "ryucca", label: "Red yucca", icon: "M10 21q-4-5-5-8M10 21q-1-5 0-8M10 21q3-4 4-7M11 21q4-8 7-18M17 6l2 1M16 9l2 1M15 12l2 1" },
    { kind: "plant", label: "Plant", icon: "M12 21v-8M12 13c0-4 3-6 7-6 0 4-3 6-7 6zM12 13c0-3-2.5-5-6-5 0 3 2.5 5 6 5z" },
    { kind: "creosote", label: "Creosote bush", icon: "M12 21v-7M12 14l-5-5M12 14l5-6M12 14V7M4 15a8 7 0 0 1 16 0" },
    { kind: "brittle", label: "Brittlebush", icon: "M3 20a9 6 0 0 1 18 0zM8 9v5M12 7v6M16 9v5M7 7.5a1 1 0 1 0 2 0a1 1 0 1 0-2 0zM11 5.5a1 1 0 1 0 2 0a1 1 0 1 0-2 0zM15 7.5a1 1 0 1 0 2 0a1 1 0 1 0-2 0z" } ] },
  { key: "site", label: "Site", icon: "M3 4h18v16H3zM6 12h7v4H6zM15 16l2-6 2 6z", items: [
    { kind: "yard", label: "Laydown yard", icon: "M3 4h18v16H3zM6 12h7v4H6zM15 16l2-6 2 6z" },
    { kind: "tank", label: "Storage tank", icon: "M5 6a7 2.5 0 1 0 14 0a7 2.5 0 1 0 -14 0zM5 6v13c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V6M16 7v13" },
    { kind: "pond", label: "Pond", icon: "M3 12a9 6.5 0 1 0 18 0a9 6.5 0 1 0 -18 0zM8 11.5c1.2-1 2.4-1 3.6 0s2.4 1 3.6 0M9.5 14.5c.9-.7 1.8-.7 2.7 0" },
    { kind: "fence", label: "Metal fence", icon: "M4 20V6M10 20V6M16 20V6M22 20V6M7 20V9M13 20V9M19 20V9M2 9h21M2 17h21" } ] },
  { key: "move", label: "Moving", icon: "M5 16V11l2-5h10l2 5v5M3 16h18v3H3zM6 19a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0zM15 19a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0z", items: [
    { kind: "car", label: "Moving car", icon: "M5 16V11l2-5h10l2 5v5M3 16h18v3H3zM6 19a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0zM15 19a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0z" },
    { kind: "person", label: "Walking person", icon: "M10 4.5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0zM12 7v7M8 11l4-3 4 3M9 21l3-7 3 7" } ] }
];
var TOOL_ICONS = {
  sel: "M5 3l14 8-6 1.6L10 19z",
  ground: "M4 7l9-3 7 6-3 9-11 1zM9 10h.01M13 9h.01M11 14h.01M15 13h.01M9 17h.01",
  sets: "M3 3h8v8H3zM13 3h8v8H13zM3 13h8v8H3zM17 14v6M14 17h6",
  route: "M3 19a2 2 0 1 0 4 0a2 2 0 1 0-4 0zM17 5a2 2 0 1 0 4 0a2 2 0 1 0-4 0zM7 19h8a4 4 0 0 0 0-8H9a4 4 0 0 1 0-8h8",
  closed: "M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0zM7 12h10",
  detour: "M4 18h9V8h6M15 4l4 4-4 4",
  cline: "M7 20l4-15h2l4 15zM4 20h16",
  clane: "M3 4v16M21 4v16M12 4v3M12 10v3M14 9h6v4h-6zM15 13v3M19 13v3",
  pzone: "M4 4h16v16H4zM9 17V7h4a3 3 0 0 1 0 6H9",
  nzone: "M4 4h16v16H4zM8 8l8 8M16 8l-8 8",
  proute: "M4 20V9a5 5 0 0 1 5-5h9M14 0.5L18 4l-4 3.5"
};
// The label of something that can be added, e.g. "Curved road"
function addLabel(kind) {
  var hit = '';
  ADD_LIST.forEach(function (g) { g.items.forEach(function (i) { if (i.kind === kind) hit = i.label; }); });
  return hit || 'Object';
}
