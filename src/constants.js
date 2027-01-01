export const scaleFactor = 4;

// How many different objects must be visited before the door opens
export const objectsToUnlock = 5;

// Rows of public/hero.png, in order. The first one is the default.
// Secret outfits stay locked until the player earns them (see main.js).
export const outfits = [
  { id: "hoodie" },
  { id: "suit" },
  { id: "football" },
  { id: "wizard" },
  { id: "hunter" },
  { id: "pirate", secret: true }, // collect every skill
  { id: "legend", secret: true }, // see every project and open the treasure
];

// Frames of public/projects.png, in order. Titles and descriptions are in texts.js.
const GITHUB = "https://github.com/Ahmedbenabdallah29435";
export const projects = [
  { url: `${GITHUB}/Springboot-Angular-Project-Champion-Real-Estate`, tags: ["Java", "Spring Boot", "Spring Security", "MySQL"] },
  { url: `${GITHUB}/Microservice-Project`, tags: ["Spring Cloud", "Angular", "MongoDB", "Docker"] },
  { url: `${GITHUB}/DevopsProject2023`, tags: ["Java", "Spring Boot", "JPA", "MySQL"] },
  { url: `${GITHUB}/Smart_Municipality_Project`, tags: ["C++", "Qt"] },
];

// Frames of public/skills.png, in order, with their place on the map (map pixels)
export const skills = [
  { name: "Java", x: 88, y: 166 },
  { name: "Spring Boot", x: 196, y: 166 },
  { name: "Angular", x: 290, y: 168 },
  { name: "Docker", x: 252, y: 24 },
  { name: "C++", x: 550, y: 108 },
  { name: "JavaScript", x: 340, y: 116 },
];
