package com.panorama.mail.model;

public class Produtor extends Usuario{

    private Integer idProdutor;

    public Produtor(String nome){
        super(nome);
    }

    public Produtor(String nome, String email) {
        super(nome, email);
    }

    public Produtor(Integer idProdutor,String nome, String email) {
        super(nome, email);
        this.idProdutor = idProdutor;
    }

    public Integer getIdProdutor() {
        return idProdutor;
    }

    public void setIdProdutor(Integer idProdutor) {
        this.idProdutor = idProdutor;
    }
}
