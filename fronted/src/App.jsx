import { Navigate, Route, Routes } from "react-router-dom"
import Layout from "./components/Layout"
import { ToastProvider } from "./components/ui"
import { AuthProvider, useAuth } from "./context/AuthContext"
import Login from "./Pages/Login"
import Register from "./Pages/Register"
import Dashboard from "./Pages/Dashboard"
import Catalog from "./Pages/Catalog"
import Opac from "./Pages/Opac"
import Circulation from "./Pages/Circulation"
import Patrons from "./Pages/Patrons"
import PatronDetail from "./Pages/PatronDetail"
import MyLoans from "./Pages/MyLoans"

function RequireAuth() {
    const { user } = useAuth()
    if (!user) return <Navigate to="/login" replace />
    return <Layout />
}

function LibrarianOnly({ children }) {
    const { user } = useAuth()
    if (user?.role !== "librarian") return <Navigate to="/opac" replace />
    return children
}

function Home() {
    const { user } = useAuth()
    return user?.role === "librarian" ? <Dashboard /> : <Navigate to="/opac" replace />
}

export default function App() {
    return (
        <AuthProvider>
            <ToastProvider>
                <Routes>
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route element={<RequireAuth />}>
                        <Route path="/" element={<Home />} />
                        <Route path="/opac" element={<Opac />} />
                        <Route path="/my-loans" element={<MyLoans />} />
                        <Route path="/catalog" element={<LibrarianOnly><Catalog /></LibrarianOnly>} />
                        <Route path="/circulation" element={<LibrarianOnly><Circulation /></LibrarianOnly>} />
                        <Route path="/patrons" element={<LibrarianOnly><Patrons /></LibrarianOnly>} />
                        <Route path="/patrons/:id" element={<LibrarianOnly><PatronDetail /></LibrarianOnly>} />
                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Route>
                </Routes>
            </ToastProvider>
        </AuthProvider>
    )
}
