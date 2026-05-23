import path from "path";
import webpack from "webpack";
import nodeExternals from "webpack-node-externals";
import Dotenv from "dotenv-webpack";
import RemovePlugin from "remove-files-webpack-plugin";
import CopyWebpackPlugin from "copy-webpack-plugin";

import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT_DIR = __dirname;

const ENV_MODE = process.env.NODE_ENV;

const isDev = ["development", "local"].includes(ENV_MODE);
console.log("isDev=======>", isDev);
const isProduction = ENV_MODE === "production";

export default {
  mode: isProduction ? "production" : "development",

  entry: {
    main: "./server.js",
  },

  output: {
    path: path.resolve(__dirname, "dist"),
    publicPath: "/",
    filename: "index.cjs",
    clean: true,
    pathinfo: false,
  },

  target: "node",

  externals: [nodeExternals()],

  resolve: {
    extensions: [".js"],
  },

  module: {
    rules: [
      {
        test: /\.js$/,
        exclude: /node_modules/,
        use: {
          loader: "babel-loader",
        },
      },

      {
        test: /\.css$/,
        use: ["style-loader", "css-loader"],
      },

      {
        test: /\.ejs$/,
        loader: "ejs-loader",
      },
    ],
  },

  stats: {
    errorDetails: true,
  },

  plugins: [
    new webpack.ProgressPlugin(),

    new Dotenv({
      path: `${ROOT_DIR}/.env.${process.env.NODE_ENV || "development"}`,
    }),

    new webpack.DefinePlugin({
      "process.env.BROWSER": JSON.stringify(false),

      __DEV__: JSON.stringify(isDev),

      __PROD__: JSON.stringify(isProduction),
    }),

    new RemovePlugin({
      before: {
        include: ["./dist"],
      },
    }),

    new CopyWebpackPlugin({
      patterns: [
        {
          from: "**/*",

          to: "public/",

          context: "public/",

          noErrorOnMissing: true,

          globOptions: {
            ignore: ["**/*.js", "**/*.jsx", "**/*.ts", "**/*.tsx"],
          },
        },
      ],
    }),
  ],
};
