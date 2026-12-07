package school.sptech;

import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import school.sptech.dao.FilmeDAO;
import school.sptech.model.Filme;
import school.sptech.util.LeitorExcel;

import java.io.FileInputStream;
import java.util.List;

// Execute no lugar do Main quando quiser atualizar apenas as palavras
public class AtualizarPalavras {
    public static void main(String[] args) throws Exception {
        try (FileInputStream arquivo = new FileInputStream("imdb_movies 1.xlsx");
             Workbook workbook = new XSSFWorkbook(arquivo)) {

            List<Filme> filmes = new LeitorExcel().extrairFilmes(workbook.getSheetAt(0), new DataFormatter());
            new FilmeDAO().atualizarPalavras(filmes);
            System.out.println("Palavras atualizadas com sucesso!");
        }
    }
}
