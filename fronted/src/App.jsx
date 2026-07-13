import { Route, Routes } from "react-router-dom"
import Layout from "./components/Layout"
import { ToastProvider } from "./components/ui"
import Dashboard from "./Pages/Dashboard"
import Catalog from "./Pages/Catalog"
import Opac from "./Pages/Opac"
import Circulation from "./Pages/Circulation"
import Patrons from "./Pages/Patrons"
import PatronDetail from "./Pages/PatronDetail"

export default function App() {
    return (
        <ToastProvider>
            <Routes>
                <Route element={<Layout />}>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/catalog" element={<Catalog />} />
                    <Route path="/opac" element={<Opac />} />
                    <Route path="/circulation" element={<Circulation />} />
                    <Route path="/patrons" element={<Patrons />} />
                    <Route path="/patrons/:id" element={<PatronDetail />} />
                </Route>
            </Routes>
        </ToastProvider>
    )
}
