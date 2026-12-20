const { verificarPermissao } = require("../servicos/permissaoService")

function verificarPermissaoMiddleware(modulo, acao) {
    return async (req, res, next) => {
        try {
            let temPermissao = await verificarPermissao(req.usuario.id, modulo, acao)
            
            if (!temPermissao) {
                // registar a tentativa
                const permissaoService = require("../servicos/permissaoService")
                await permissaoService.registarLog(
                    req.usuario.id,
                    `tentativa de ${acao} em ${modulo}`,
                    modulo,
                    "acesso negado",
                    req.ip,
                    req.get('user-agent')
                )
                
                return res.status(403).json({ 
                    mensagem: "não tens permissão para realizar esta ação" 
                })
            }
            
            next()
        } catch (erro) {
            console.error("erro no middleware de permissão:", erro)
            res.status(500).json({ mensagem: "erro ao verificar permissão" })
        }
    }
}

module.exports = verificarPermissaoMiddleware