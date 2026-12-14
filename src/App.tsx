import { BrowserRouter } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { ConfigProvider, App as AntApp } from "antd";

import { queryClient } from "@src/config/queryClient";
import { AppRoutes } from "@src/routes";

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ConfigProvider
      theme={{ token: { colorPrimary: "#2855b8", borderRadius: 8 } }}
    >
      <AntApp>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AntApp>
    </ConfigProvider>
  </QueryClientProvider>
);
export default App;
