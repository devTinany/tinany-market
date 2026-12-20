const express = require("express")
const verificarToken = require("../middleware/auth")
const verificarAdmin = require("../middleware/admin")
const { extensao, guardarImagem, removerImagem } = require("../servicos/imagemService")

// junta as rotas de imagem a um modulo
function rotasImagem(router, tabela) {
    let lerImagem = express.raw({ type: "image/*", limit: "2mb" })

    router.put("/:id/imagem", verificarToken, verificarAdmin, lerImagem, async (req, res) => {
        let id = Number(req.params.id)
        if (!Number.isInteger(id)) return res.status(400).json({ mensagem: "id inválido" })
        if (!Buffer.isBuffer(req.body) || !extensao(req.body)) {
            return res.status(400).json({ mensagem: "a imagem tem de ser JPG, PNG ou WEBP" })
        }

        try {
            let imagem = await guardarImagem(tabela, id, req.body)
            if (!imagem) return res.status(404).json({ mensagem: "registo não encontrado" })
            res.status(200).json({ imagem })
        } catch (erro) {
            console.error("erro ao guardar imagem:", erro)
            res.status(500).json({ mensagem: "erro ao guardar imagem" })
        }
    })

    router.delete("/:id/imagem", verificarToken, verificarAdmin, async (req, res) => {
        let id = Number(req.params.id)
        if (!Number.isInteger(id)) return res.status(400).json({ mensagem: "id inválido" })

        try {
            let removida = await removerImagem(tabela, id)
            if (!removida) return res.status(404).json({ mensagem: "registo não encontrado" })
            res.status(200).json({ mensagem: "imagem removida" })
        } catch (erro) {
            console.error("erro ao remover imagem:", erro)
            res.status(500).json({ mensagem: "erro ao remover imagem" })
        }
    })
}

module.exports = rotasImagem
