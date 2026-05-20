import { readFileSync, writeFileSync } from "fs";
import { feature } from "topojson-client";

const topo = JSON.parse(readFileSync("/tmp/us_counties.json", "utf8"));

// Filter geometries to Louisiana only (FIPS state = 22)
const louisiana = {
  ...topo,
  objects: {
    counties: {
      ...topo.objects.counties,
      geometries: topo.objects.counties.geometries.filter(
        (g) => String(g.id).slice(0, 2) === "22"
      ),
    },
  },
};

// Convert to GeoJSON FeatureCollection
const geojson = feature(louisiana, louisiana.objects.counties);

// Ensure each feature has a NAME property (already "name" from us-atlas)
geojson.features.forEach((f) => {
  f.properties.NAME = f.properties.name;
});

const out = "public/data/louisiana_parishes.geojson";
writeFileSync(out, JSON.stringify(geojson));
console.log(`Written ${geojson.features.length} parish features to ${out}`);
console.log("Sample names:", geojson.features.slice(0, 5).map((f) => f.properties.NAME));
