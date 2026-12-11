import swaggerJsdoc from "swagger-jsdoc";
import { ENV } from "./constants.js";

const options = {
  definition: {
    openapi: "3.0.0",

    info: {
      title: "FitSphere API",
      version: "1.0.0",
      description: "FitSphere Fitness Management API",
    },

    servers: [
      {
        url: `http://localhost:${ENV.PORT}`,
      },
    ],

    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
    },
  },

  //   apis: ["./routes/api/v1/*.js"],
  apis: ["./docs/swagger/*.js"],
};

export const swaggerSpec = swaggerJsdoc(options);
