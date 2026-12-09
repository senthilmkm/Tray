import "react-native-gesture-handler";
import { registerRootComponent } from "expo";
import { installBuffer } from "./src/io/bytes";
import App from "./App";

installBuffer();
registerRootComponent(App);
