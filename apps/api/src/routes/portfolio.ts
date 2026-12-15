import { Elysia } from "elysia";

export const portfolioRoutes = new Elysia({ prefix: "/portfolio" }).get(
  "/:address",
  ({ params }) => {
    return {
      address: params.address,
      positions: [],
    };
  }
);
